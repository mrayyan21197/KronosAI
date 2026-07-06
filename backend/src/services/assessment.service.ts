import crypto from 'crypto';
import { z } from 'zod';
import { Assessment } from '../models/Assessment.model';
import { Candidate } from '../models/Candidate.model';
import { Job } from '../models/Job.model';
import { Organization } from '../models/Organization.model';
import { safeJsonParse, stripJsonFences } from '../utils/safeJsonParse';
import { callOpenRouterWithFallback } from './ai.service';
import { emailService } from './email.service';

const questionSchema = z.object({
  id: z.string().min(1),
  text: z.string().min(1),
  type: z.enum(['text', 'code']),
});

const generatedQuestionsSchema = z.object({
  questions: z.array(questionSchema).min(1).max(3),
});

const TEST_GENERATION_SYSTEM = `You are a senior technical interviewer designing a hyper-customized screening assessment.
Generate exactly 3 highly challenging interview questions tailored to the candidate's resume and the matched job description.
Requirements:
- Mix technical conceptual questions and real-world scenario coding problems (type "code" for coding scenarios).
- Target vague resume claims, unverifiable achievements, and skill gaps relative to the job requirements.
- Each question must be specific — never generic "tell me about yourself" prompts.
- Questions must probe depth, not surface-level keyword matching.

Return JSON only — no markdown fences:
{"questions":[{"id":"q1","text":"...","type":"text"|"code"}, {"id":"q2","text":"...","type":"text"|"code"}, {"id":"q3","text":"...","type":"text"|"code"}]}`;

export async function generateCustomTest(
  candidateId: string,
  organizationId: string,
): Promise<void> {
  console.log(
    `[assessment] Generating custom test for candidate ${candidateId} (org ${organizationId})`,
  );

  const candidate = await Candidate.findOne({
    _id: candidateId,
    organizationId,
  });

  if (candidate === null || candidate.rawResumeText === undefined) {
    throw new Error('Candidate resume not available for test generation');
  }

  const job =
    candidate.jobId !== undefined
      ? await Job.findOne({ _id: candidate.jobId, organizationId })
      : null;

  const jobContext = job
    ? `TITLE: ${job.title}\nDESCRIPTION: ${job.description}\nREQUIREMENTS: ${job.requirements}`
    : 'No matched job — infer likely role from resume and probe accordingly.';

  const prompt = `${jobContext}\n\nRESUME:\n${candidate.rawResumeText}\n\nReturn exactly 3 targeted questions as JSON.`;

  const raw = await callOpenRouterWithFallback(
    prompt,
    TEST_GENERATION_SYSTEM,
    true,
  );

  let parsed: z.infer<typeof generatedQuestionsSchema>;

  try {
    const json = safeJsonParse<unknown>(raw) ?? JSON.parse(stripJsonFences(raw));
    const validated = generatedQuestionsSchema.safeParse(json);

    if (!validated.success) {
      throw new Error('Generated questions failed schema validation');
    }

    parsed = validated.data;
  } catch (error) {
    console.error(
      '[assessment] Failed to parse generated questions:',
      error instanceof Error ? error.message : error,
    );
    throw new Error('Failed to generate assessment questions');
  }

  const token = crypto.randomBytes(32).toString('hex');
  const questions = parsed.questions.slice(0, 3);

  await Assessment.create({
    candidateId,
    organizationId,
    questions,
    token,
  });

  await Candidate.findOneAndUpdate(
    { _id: candidateId, organizationId },
    { status: 'test_sent' },
  );

  const organization = await Organization.findById(organizationId).select('name');
  const organizationName = organization?.name ?? 'Our team';

  await emailService.sendAssessmentInvite(
    candidate.email,
    candidate.name,
    token,
    job?.title ?? 'Open Position',
    organizationName,
  );

  console.log(
    `[assessment] Invite emailed to ${candidate.email} for ${job?.title ?? 'Open Position'}`,
  );
}

const gradePayloadSchema = z.object({
  aiScore: z.number().min(0).max(100),
  aiFeedback: z.string().min(1),
  securityFlags: z.array(z.string()).optional(),
});

const GRADE_SYSTEM = `You are a strict technical assessor grading candidate assessment submissions.
Evaluate each answer against the job requirements and the intent of each question.
Detect boilerplate ChatGPT-style patterns: generic phrasing, lack of specifics, hedging language, and copy-pasted textbook definitions.
If answers appear AI-generated without genuine personal experience, add "ai_signature_detected" to securityFlags.

Return JSON only — no markdown fences:
{"aiScore": number 0-100, "aiFeedback": string, "securityFlags": string[]}`;

export async function gradeAssessmentSubmission(
  assessmentId: string,
  organizationId: string,
  submittedAnswers: Array<{ questionId: string; text: string }>,
  clientSecurityFlags: string[] = [],
): Promise<void> {
  console.log(
    `[assessment] Grading submission ${assessmentId} (org ${organizationId})`,
  );

  const assessment = await Assessment.findOne({
    _id: assessmentId,
    organizationId,
  });

  if (assessment === null) {
    throw new Error('Assessment not found');
  }

  const candidate = await Candidate.findOne({
    _id: assessment.candidateId,
    organizationId,
  });

  const job =
    candidate?.jobId !== undefined
      ? await Job.findOne({ _id: candidate.jobId, organizationId })
      : null;

  const prompt = `JOB: ${job?.title ?? 'N/A'}
REQUIREMENTS: ${job?.requirements ?? 'N/A'}
QUESTIONS: ${JSON.stringify(assessment.questions)}
ANSWERS: ${JSON.stringify(submittedAnswers)}
CLIENT_SECURITY_FLAGS: ${JSON.stringify(clientSecurityFlags)}`;

  const raw = await callOpenRouterWithFallback(prompt, GRADE_SYSTEM, true);

  let aiScore = 0;
  let aiFeedback = 'Unable to grade responses automatically.';
  let modelSecurityFlags: string[] = [];

  try {
    const json =
      safeJsonParse<unknown>(raw) ?? JSON.parse(stripJsonFences(raw));
    const validated = gradePayloadSchema.safeParse(json);

    if (validated.success) {
      aiScore = validated.data.aiScore;
      aiFeedback = validated.data.aiFeedback;
      modelSecurityFlags = validated.data.securityFlags ?? [];
    } else {
      console.warn('[assessment] Grade JSON schema mismatch — using safe defaults');
    }
  } catch (error) {
    console.error(
      '[assessment] Failed to parse grade output:',
      error instanceof Error ? error.message : error,
    );
  }

  const securityFlags = [
    ...new Set([...modelSecurityFlags, ...clientSecurityFlags]),
  ];

  await Assessment.findOneAndUpdate(
    { _id: assessmentId, organizationId },
    {
      answers: submittedAnswers,
      aiScore,
      aiFeedback,
      securityFlags,
      completedAt: new Date(),
    },
  );

  await Candidate.findOneAndUpdate(
    { _id: assessment.candidateId, organizationId },
    { status: 'test_completed' },
  );

  console.log(
    `[assessment] Graded ${assessmentId}: score=${aiScore}, flags=[${securityFlags.join(', ')}]`,
  );
}
