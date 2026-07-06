import mongoose from 'mongoose';
import { z } from 'zod';
import { Job } from '../models/Job.model';
import { cosineSimilarity } from '../utils/cosineSimilarity';
import { safeJsonParse, stripJsonFences } from '../utils/safeJsonParse';
import { callOpenRouterWithFallback, generateEmbedding, isVectorMatchEnabled } from './ai.service';

/** Minimum cosine similarity: cos(θ) = (A·B) / (||A|| ||B||) */
export const SIMILARITY_THRESHOLD = 0.65;

/** Minimum LLM confidence (0–100) to accept a job match when vector search fails. */
export const LLM_MATCH_MIN_CONFIDENCE = 45;

const JOB_MATCHER_SYSTEM_PROMPT = `You are an expert technical recruiter routing inbound resumes to the correct open requisition.
You will receive the full text of a candidate resume and every currently open job posting (title, description, requirements).
Pick the single best-matching job based on:
- Role title and seniority alignment
- Must-have skills and tech stack overlap
- Domain and industry experience
- Overall career trajectory fit

Do not force a match when the resume clearly targets a different role than all openings.
Return JSON only — no markdown fences:
{"jobId": string | null, "matchScore": number, "reason": string}

Rules:
- jobId must be one of the provided job IDs, or null if no reasonable fit exists
- matchScore is your confidence in the match from 0 to 100
- reason is one concise sentence for HR explaining the match or mismatch`;

const jobMatchSchema = z.object({
  jobId: z.string().nullable(),
  matchScore: z.number().min(0).max(100),
  reason: z.string().min(1),
});

export type JobMatchResult = {
  jobId: string | null;
  method: 'vector' | 'llm' | 'none';
  reason?: string;
  confidence?: number;
};

function truncateForPrompt(text: string, maxLength: number): string {
  const trimmed = text.trim();

  if (trimmed.length <= maxLength) {
    return trimmed;
  }

  return `${trimmed.slice(0, maxLength)}…`;
}

async function loadOpenJobs(organizationId: string) {
  const now = new Date();

  return Job.find({
    organizationId,
    status: 'open',
    expiresAt: { $gt: now },
  })
    .select('_id title description requirements')
    .lean();
}

function parseJobMatchResponse(
  raw: string,
  validJobIds: Set<string>,
): z.infer<typeof jobMatchSchema> | null {
  const stripped = stripJsonFences(raw);

  let parsed: unknown;

  try {
    parsed = JSON.parse(stripped);
  } catch {
    parsed = safeJsonParse<unknown>(stripped);
  }

  const validated = jobMatchSchema.safeParse(parsed);

  if (!validated.success) {
    return null;
  }

  if (
    validated.data.jobId !== null &&
    !validJobIds.has(validated.data.jobId)
  ) {
    return null;
  }

  return validated.data;
}

async function findBestMatchingJobWithLlm(
  organizationId: string,
  resumeText: string,
  openJobs: Array<{
    _id: mongoose.Types.ObjectId;
    title: string;
    description: string;
    requirements: string;
  }>,
): Promise<JobMatchResult> {
  if (openJobs.length === 0) {
    return { jobId: null, method: 'none', reason: 'No open jobs available' };
  }

  const validJobIds = new Set(openJobs.map((job) => job._id.toString()));

  const jobsBlock = openJobs
    .map((job, index) => {
      const jobId = job._id.toString();

      return `JOB ${index + 1}
ID: ${jobId}
TITLE: ${job.title}
DESCRIPTION:
${truncateForPrompt(job.description, 2000)}
REQUIREMENTS:
${truncateForPrompt(job.requirements, 1500)}`;
    })
    .join('\n\n');

  const prompt = `OPEN POSITIONS (${openJobs.length}):
${jobsBlock}

CANDIDATE RESUME:
${truncateForPrompt(resumeText, 8000)}

Select the best matching job ID from the list above, or null if none fit.
Respond with strict JSON only:
{"jobId": "<id or null>", "matchScore": <0-100>, "reason": "<one sentence>"}`;

  console.log(
    `[matcher] LLM job routing for org ${organizationId} across ${openJobs.length} open job(s)`,
  );

  const raw = await callOpenRouterWithFallback(
    prompt,
    JOB_MATCHER_SYSTEM_PROMPT,
    true,
  );

  const match = parseJobMatchResponse(raw, validJobIds);

  if (match === null) {
    console.warn('[matcher] LLM job match returned invalid JSON — no match');
    return {
      jobId: null,
      method: 'none',
      reason: 'LLM job matcher returned an invalid response',
    };
  }

  if (
    match.jobId === null ||
    match.matchScore < LLM_MATCH_MIN_CONFIDENCE
  ) {
    console.log(
      `[matcher] LLM found no acceptable match (score=${match.matchScore}): ${match.reason}`,
    );
    return {
      jobId: null,
      method: 'none',
      reason: match.reason,
      confidence: match.matchScore,
    };
  }

  console.log(
    `[matcher] LLM matched job ${match.jobId} (confidence=${match.matchScore}): ${match.reason}`,
  );

  return {
    jobId: match.jobId,
    method: 'llm',
    reason: match.reason,
    confidence: match.matchScore,
  };
}

function isVectorIndexError(error: unknown): boolean {
  if (!(error instanceof Error)) {
    return false;
  }

  const message = error.message.toLowerCase();
  return (
    message.includes('vector') ||
    message.includes('$vectorsearch') ||
    message.includes('index not found') ||
    message.includes('search index') ||
    message.includes('atlas search')
  );
}

/**
 * Programmatic fallback when Atlas Vector Search is unavailable or yields no match.
 * Loads active, non-expired jobs and ranks by in-memory cosine similarity.
 */
async function findBestJobInMemory(
  organizationId: string,
  resumeEmbedding: number[],
): Promise<string | null> {
  const now = new Date();

  console.log(
    `[matcher] Fetching active non-expired jobs for in-memory similarity (org ${organizationId})`,
  );

  const jobs = await Job.find({
    organizationId,
    status: 'open',
    expiresAt: { $gt: now },
    embedding: { $exists: true, $ne: [] },
  });

  console.log(`[matcher] Loaded ${jobs.length} job(s) with embeddings for comparison`);

  let bestJobId: string | null = null;
  let bestScore = SIMILARITY_THRESHOLD;

  for (const job of jobs) {
    if (job.embedding === undefined || job.embedding.length === 0) {
      continue;
    }

    const score = cosineSimilarity(resumeEmbedding, job.embedding);

    if (score > bestScore) {
      bestScore = score;
      bestJobId = job._id.toString();
    }
  }

  if (bestJobId !== null) {
    console.log(
      `[matcher] In-memory best match: job ${bestJobId} (cosine ${bestScore.toFixed(4)} > ${SIMILARITY_THRESHOLD})`,
    );
  } else {
    console.log(
      `[matcher] No in-memory match exceeded threshold ${SIMILARITY_THRESHOLD}`,
    );
  }

  return bestJobId;
}

async function findBestMatchingJobVector(
  organizationId: string,
  resumeText: string,
): Promise<string | null> {
  console.log(`[matcher] Generating embedding for resume (org ${organizationId})`);
  const resumeEmbedding = await generateEmbedding(resumeText);
  console.log(`[matcher] Resume embedding generated (${resumeEmbedding.length} dimensions)`);

  try {
    console.log('[matcher] Attempting MongoDB Atlas $vectorSearch query');

    const results = await Job.aggregate<{ _id: mongoose.Types.ObjectId; score: number }>([
      {
        $vectorSearch: {
          index: 'job_embeddings',
          path: 'embedding',
          queryVector: resumeEmbedding,
          numCandidates: 50,
          limit: 1,
          filter: {
            organizationId: new mongoose.Types.ObjectId(organizationId),
            status: 'open',
            expiresAt: { $gt: new Date() },
          },
        },
      },
      {
        $project: {
          _id: 1,
          score: { $meta: 'vectorSearchScore' },
        },
      },
    ]);

    const top = results[0];

    if (top !== undefined && top.score >= SIMILARITY_THRESHOLD) {
      console.log(
        `[matcher] Vector search match: job ${top._id.toString()} (score ${top.score.toFixed(4)})`,
      );
      return top._id.toString();
    }

    if (top === undefined) {
      console.log('[matcher] Vector search returned empty — activating in-memory fallback');
    } else {
      console.log(
        `[matcher] Vector search top score ${top.score.toFixed(4)} below threshold — activating in-memory fallback`,
      );
    }
  } catch (error) {
    if (isVectorIndexError(error)) {
      console.warn(
        '[matcher] Vector search index unavailable — activating in-memory fallback',
      );
    } else {
      console.warn(
        '[matcher] Vector search query failed — activating in-memory fallback:',
        error instanceof Error ? error.message : error,
      );
    }
  }

  return findBestJobInMemory(organizationId, resumeEmbedding);
}

export async function findBestMatchingJobDetailed(
  organizationId: string,
  resumeText: string,
): Promise<JobMatchResult> {
  const openJobs = await loadOpenJobs(organizationId);

  if (openJobs.length === 0) {
    console.log(`[matcher] No open jobs for org ${organizationId}`);
    return { jobId: null, method: 'none', reason: 'No open jobs available' };
  }

  let vectorJobId: string | null = null;

  if (isVectorMatchEnabled()) {
    try {
      vectorJobId = await findBestMatchingJobVector(organizationId, resumeText);
    } catch (error) {
      console.warn(
        '[matcher] Vector pipeline failed — falling back to LLM job router:',
        error instanceof Error ? error.message : error,
      );
    }
  } else {
    console.log(
      '[matcher] Vector matching disabled — using LLM job router with open positions',
    );
  }

  if (vectorJobId !== null) {
    return { jobId: vectorJobId, method: 'vector' };
  }

  console.log('[matcher] Trying LLM job router with all open positions');

  return findBestMatchingJobWithLlm(organizationId, resumeText, openJobs);
}

export async function findBestMatchingJob(
  organizationId: string,
  resumeText: string,
): Promise<string | null> {
  const result = await findBestMatchingJobDetailed(organizationId, resumeText);
  return result.jobId;
}
