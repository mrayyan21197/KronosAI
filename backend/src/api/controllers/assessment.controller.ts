import { z } from 'zod';
import { Assessment } from '../../models/Assessment.model';
import { Candidate } from '../../models/Candidate.model';
import { Job } from '../../models/Job.model';
import { gradeAssessmentSubmission } from '../../services/assessment.service';
import { ApiError } from '../../utils/ApiError';
import { asyncHandler } from '../../utils/asyncHandler';

const submitSchema = z.object({
  answers: z
    .array(
      z.object({
        questionId: z.string().min(1),
        text: z.string(),
      }),
    )
    .optional()
    .default([]),
  securityFlags: z.array(z.string()).optional().default([]),
});

export const getAssessmentByToken = asyncHandler(async (req, res) => {
  const { token } = req.params;

  if (typeof token !== 'string' || token.trim().length === 0) {
    throw new ApiError(404, 'Assessment not found');
  }

  const assessment = await Assessment.findOne({ token }).lean();

  if (assessment === null) {
    throw new ApiError(404, 'Assessment not found');
  }

  if (assessment.completedAt !== undefined) {
    throw new ApiError(410, 'This assessment has already been submitted');
  }

  const candidate = await Candidate.findOne({
    _id: assessment.candidateId,
    organizationId: assessment.organizationId,
  });

  if (candidate === null) {
    throw new ApiError(404, 'Assessment not found');
  }

  const job =
    candidate.jobId !== undefined
      ? await Job.findOne({
          _id: candidate.jobId,
          organizationId: assessment.organizationId,
        }).select('title')
      : null;

  res.status(200).json({
    success: true,
    jobTitle: job?.title ?? 'Open Position',
    questions: assessment.questions,
  });
});

export const submitAssessmentByToken = asyncHandler(async (req, res) => {
  const { token } = req.params;

  if (typeof token !== 'string' || token.trim().length === 0) {
    throw new ApiError(404, 'Assessment not found');
  }

  const parsed = submitSchema.safeParse(req.body);

  if (!parsed.success) {
    throw new ApiError(
      400,
      parsed.error.issues[0]?.message ?? 'Invalid assessment submission payload',
    );
  }

  const assessment = await Assessment.findOne({ token });

  if (assessment === null) {
    throw new ApiError(404, 'Assessment not found');
  }

  if (assessment.completedAt !== undefined) {
    throw new ApiError(410, 'This assessment has already been submitted');
  }

  const answerMap = new Map(
    parsed.data.answers.map((answer) => [answer.questionId, answer.text]),
  );

  const normalizedAnswers = assessment.questions.map((question) => ({
    questionId: question.id,
    text: (answerMap.get(question.id) ?? '').trim(),
  }));

  const hasContent = normalizedAnswers.some((answer) => answer.text.length > 0);
  const isTimeExpired = parsed.data.securityFlags.includes('time_expired');

  if (!hasContent && !isTimeExpired) {
    throw new ApiError(
      400,
      'At least one answer must contain text, or submit with time_expired flag',
    );
  }

  await gradeAssessmentSubmission(
    assessment._id.toString(),
    assessment.organizationId.toString(),
    normalizedAnswers,
    parsed.data.securityFlags,
  );

  res.status(200).json({
    success: true,
    message: 'Assessment submitted successfully',
  });
});
