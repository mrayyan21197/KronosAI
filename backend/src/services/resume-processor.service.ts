import { UnrecoverableError } from 'bullmq';
import { PDFParse } from 'pdf-parse';
import { Candidate } from '../models/Candidate.model';
import { Job } from '../models/Job.model';
import { Organization } from '../models/Organization.model';
import type { ResumeQueuePayload } from './queue.service';
import { evaluateCandidate } from './evaluator.service';
import { findBestMatchingJobDetailed, LLM_MATCH_MIN_CONFIDENCE, type JobMatchResult } from './matcher.service';
import { scrubPiiFromResumeText } from '../utils/piiScrubber';

function normalizeJobBuffer(value: unknown): Buffer {
  if (Buffer.isBuffer(value)) {
    return value;
  }

  if (
    typeof value === 'object' &&
    value !== null &&
    'type' in value &&
    value.type === 'Buffer' &&
    'data' in value &&
    Array.isArray(value.data)
  ) {
    return Buffer.from(value.data);
  }

  throw new UnrecoverableError('Invalid file buffer in resume queue job');
}

async function extractPdfText(fileBuffer: Buffer): Promise<string> {
  const parser = new PDFParse({ data: fileBuffer });

  try {
    const result = await parser.getText();
    return result.text;
  } finally {
    await parser.destroy();
  }
}

function isJobEligibleForMatching(status: string, expiresAt: Date): boolean {
  return status === 'open' && expiresAt > new Date();
}

function buildNoMatchSummary(
  jobMatch: JobMatchResult,
  openJobCount: number,
): string {
  const lines: string[] = ['Status: No acceptable job match found'];

  if (jobMatch.confidence !== undefined) {
    lines.push(
      `Routing confidence: ${jobMatch.confidence}/100 (minimum ${LLM_MATCH_MIN_CONFIDENCE} required)`,
    );
  }

  if (jobMatch.reason !== undefined && jobMatch.reason.trim().length > 0) {
    lines.push('', 'Analysis:', jobMatch.reason.trim());
  } else if (openJobCount === 0) {
    lines.push('', 'Analysis:', 'No open jobs available for automatic matching.');
  } else {
    lines.push(
      '',
      'Analysis:',
      'No automatic job match found across open positions. Manual allocation required by HR.',
    );
  }

  return lines.join('\n');
}

function buildMatchedSummary(
  jobMatch: JobMatchResult,
  evaluationSummary: string,
): string {
  const lines: string[] = ['Status: Matched to open role'];

  if (jobMatch.confidence !== undefined) {
    lines.push(`Routing confidence: ${jobMatch.confidence}/100`);
  }

  if (jobMatch.reason !== undefined && jobMatch.reason.trim().length > 0) {
    lines.push('', 'Routing analysis:', jobMatch.reason.trim());
  }

  lines.push('', 'Evaluation:', evaluationSummary.trim());

  return lines.join('\n');
}

export async function processResumePayload(
  payload: ResumeQueuePayload,
): Promise<void> {
  const { organizationId, candidateId, emailSubject, fileName } = payload;

  console.log(
    `[resume-processor] ▶ Processing candidate ${candidateId}, org ${organizationId}`,
  );
  console.log(
    `[resume-processor]   Subject: "${emailSubject}", file: "${fileName}"`,
  );

  const fileBuffer = normalizeJobBuffer(payload.fileBuffer);
  const extractedText = await extractPdfText(fileBuffer);

  if (extractedText.trim().length === 0) {
    console.error(
      `[resume-processor] ✗ PDF extraction failed for candidate ${candidateId}: empty text`,
    );
    throw new UnrecoverableError(
      'PDF text extraction yielded no valid characters',
    );
  }

  console.log(
    `[resume-processor]   Extracted ${extractedText.length} characters from PDF`,
  );

  await Candidate.findOneAndUpdate(
    { _id: candidateId, organizationId },
    { rawResumeText: extractedText },
  );

  const jobMatch = await findBestMatchingJobDetailed(
    organizationId,
    extractedText,
  );

  if (jobMatch.jobId === null) {
    const openJobCount = await Job.countDocuments({
      organizationId,
      status: 'open',
      expiresAt: { $gt: new Date() },
    });

    const summary = buildNoMatchSummary(jobMatch, openJobCount);

    await Candidate.findOneAndUpdate(
      { _id: candidateId, organizationId },
      {
        status: 'evaluated',
        aiSummary: summary,
      },
    );

    console.log(
      `[resume-processor] ✓ Candidate ${candidateId} → evaluated (no job match)`,
    );
    return;
  }

  const matchedJobId = jobMatch.jobId;

  const jobRecord = await Job.findOne({
    _id: matchedJobId,
    organizationId,
  });

  if (jobRecord === null) {
    throw new UnrecoverableError(
      `Matched job ${matchedJobId} not found for organization ${organizationId}`,
    );
  }

  if (!isJobEligibleForMatching(jobRecord.status, jobRecord.expiresAt)) {
    await Candidate.findOneAndUpdate(
      { _id: candidateId, organizationId },
      {
        status: 'evaluated',
        aiSummary:
          'Matched job is no longer active. Manual job allocation required by HR.',
      },
    );

    console.log(
      `[resume-processor] ✓ Candidate ${candidateId} → evaluated (inactive job)`,
    );
    return;
  }

  await Candidate.findOneAndUpdate(
    { _id: candidateId, organizationId },
    { jobId: matchedJobId },
  );

  const organization = await Organization.findOne({ _id: organizationId });

  if (organization === null) {
    throw new UnrecoverableError(
      `Organization ${organizationId} not found during evaluation`,
    );
  }

  let resumeForEvaluation = extractedText;

  if (organization.piiScrubbingEnabled) {
    resumeForEvaluation = scrubPiiFromResumeText(extractedText);
  }

  console.log(
    `[resume-processor]   Running LLM evaluator for candidate ${candidateId}`,
  );

  let evaluation;

  try {
    evaluation = await evaluateCandidate(
      resumeForEvaluation,
      jobRecord.description,
      jobRecord.requirements,
    );
  } catch (error) {
    console.error(
      `[resume-processor] ✗ Evaluation failed for candidate ${candidateId}:`,
      error instanceof Error ? error.message : error,
    );

    await Candidate.findOneAndUpdate(
      { _id: candidateId, organizationId },
      {
        status: 'evaluated',
        aiSummary:
          'Automatic evaluation failed due to malformed model output. Manual review required.',
      },
    );
    return;
  }

  const status =
    evaluation.score >= organization.scoringThreshold
      ? 'shortlisted'
      : 'evaluated';

  await Candidate.findOneAndUpdate(
    { _id: candidateId, organizationId },
    {
      matchScore: evaluation.score,
      aiSummary:
        jobMatch.method === 'llm'
          ? buildMatchedSummary(jobMatch, evaluation.summary)
          : evaluation.summary,
      status,
    },
  );

  console.log(
    `[resume-processor] ✓ Candidate ${candidateId} → ${status} (score=${evaluation.score})`,
  );
}
