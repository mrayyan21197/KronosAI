import crypto from 'crypto';
import type { Request } from 'express';
import mongoose from 'mongoose';
import { z } from 'zod';
import { env } from '../../config/env';
import { Assessment } from '../../models/Assessment.model';
import { Candidate, type CandidateStatus } from '../../models/Candidate.model';
import { Job } from '../../models/Job.model';
import { Organization } from '../../models/Organization.model';
import { generateCustomTest } from '../../services/assessment.service';
import { emailService } from '../../services/email.service';
import {
  resolveCandidateMeetingLink,
  resolveInterviewerMeetingLink,
} from '../../services/meeting.service';
import { ApiError } from '../../utils/ApiError';
import { asyncHandler } from '../../utils/asyncHandler';

const candidateStatusSchema = z.enum([
  'parsing',
  'evaluated',
  'shortlisted',
  'test_sent',
  'test_completed',
  'interview_scheduled',
  'rejected',
  'selected',
]);

const listQuerySchema = z.object({
  status: candidateStatusSchema.optional(),
  jobId: z.string().optional(),
  search: z.string().optional(),
});

function getOrganizationId(req: Request): string {
  if (req.organizationId === undefined) {
    throw new ApiError(401, 'Unauthorized');
  }

  return req.organizationId;
}

async function resolveJobTitle(
  organizationId: string,
  jobId: mongoose.Types.ObjectId | undefined,
): Promise<string> {
  if (jobId === undefined) {
    return 'Open Position';
  }

  const job = await Job.findOne({ _id: jobId, organizationId }).select('title');
  return job?.title ?? 'Open Position';
}

async function triggerStatusEmail(
  candidate: {
    _id: mongoose.Types.ObjectId;
    email: string;
    name: string;
    jobId?: mongoose.Types.ObjectId;
    scheduleToken?: string;
  },
  status: CandidateStatus,
  organizationId: string,
  feedback?: string,
): Promise<void> {
  const jobTitle = await resolveJobTitle(organizationId, candidate.jobId);
  const organization = await Organization.findById(organizationId).select('name');
  const organizationName = organization?.name ?? 'Our team';

  if (status === 'test_sent' || status === 'shortlisted') {
    const assessment = await Assessment.findOne({
      candidateId: candidate._id,
      organizationId,
    })
      .sort({ createdAt: -1 })
      .select('token');

    if (assessment?.token !== undefined) {
      await emailService.sendAssessmentInvite(
        candidate.email,
        candidate.name,
        assessment.token,
        jobTitle,
        organizationName,
      );
    }
    return;
  }

  if (status === 'interview_scheduled') {
    if (candidate.scheduleToken !== undefined) {
      await emailService.sendInterviewInvite(
        candidate.email,
        candidate.name,
        candidate.scheduleToken,
        jobTitle,
      );
    }
    return;
  }

  if (status === 'selected' || status === 'rejected') {
    await emailService.sendOutcomeEmail(
      candidate.email,
      candidate.name,
      status,
      feedback,
    );
  }
}

async function fetchDashboardAggregates(organizationId: string) {
  const orgObjectId = new mongoose.Types.ObjectId(organizationId);

  const [applicationsAgg, positionsAgg, matchScoreAgg, assessmentsAgg] =
    await Promise.all([
      Candidate.aggregate<{ total: number }>([
        { $match: { organizationId: orgObjectId } },
        { $count: 'total' },
      ]),
      Job.aggregate<{ total: number }>([
        {
          $match: {
            organizationId: orgObjectId,
            status: 'open',
          },
        },
        { $count: 'total' },
      ]),
      Candidate.aggregate<{ avg: number }>([
        {
          $match: {
            organizationId: orgObjectId,
            matchScore: { $exists: true, $ne: null },
            status: {
              $in: [
                'evaluated',
                'shortlisted',
                'test_sent',
                'test_completed',
                'interview_scheduled',
                'selected',
                'rejected',
              ],
            },
          },
        },
        { $group: { _id: null, avg: { $avg: '$matchScore' } } },
      ]),
      Assessment.aggregate<{ total: number }>([
        {
          $match: {
            organizationId: orgObjectId,
            completedAt: { $exists: true, $ne: null },
          },
        },
        { $count: 'total' },
      ]),
    ]);

  const averageMatchScore =
    Math.round((matchScoreAgg[0]?.avg ?? 0) * 100) / 100;

  return {
    totalApplications: applicationsAgg[0]?.total ?? 0,
    activeJobPositions: positionsAgg[0]?.total ?? 0,
    averageMatchScore,
    completedAssessments: assessmentsAgg[0]?.total ?? 0,
  };
}

export const getCandidates = asyncHandler(async (req, res) => {
  const organizationId = getOrganizationId(req);

  const parsed = listQuerySchema.safeParse(req.query);

  if (!parsed.success) {
    throw new ApiError(
      400,
      parsed.error.issues[0]?.message ?? 'Invalid query parameters',
    );
  }

  const filter: {
    organizationId: string;
    status?: CandidateStatus;
    jobId?: string;
    $or?: Array<{ name: RegExp } | { email: RegExp }>;
  } = { organizationId };

  if (parsed.data.status !== undefined) {
    filter.status = parsed.data.status;
  }

  if (parsed.data.jobId !== undefined) {
    if (!mongoose.isValidObjectId(parsed.data.jobId)) {
      throw new ApiError(400, 'Invalid jobId filter');
    }
    filter.jobId = parsed.data.jobId;
  }

  if (parsed.data.search !== undefined && parsed.data.search.length > 0) {
    const pattern = new RegExp(
      parsed.data.search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'),
      'i',
    );
    filter.$or = [{ name: pattern }, { email: pattern }];
  }

  const candidates = await Candidate.find(filter)
    .sort({ updatedAt: -1 })
    .lean();

  const candidateIds = candidates.map((c) => c._id);
  const assessments = await Assessment.find({
    organizationId,
    candidateId: { $in: candidateIds },
  }).lean();

  const assessmentByCandidate = new Map(
    assessments.map((item) => [item.candidateId.toString(), item]),
  );

  res.status(200).json({
    success: true,
    candidates: candidates.map((candidate) => ({
      ...candidate,
      assessment: assessmentByCandidate.get(candidate._id.toString()) ?? null,
    })),
  });
});

export const getCandidateById = asyncHandler(async (req, res) => {
  const organizationId = getOrganizationId(req);
  const { id } = req.params;

  if (typeof id !== 'string' || !mongoose.isValidObjectId(id)) {
    throw new ApiError(404, 'Candidate not found');
  }

  const candidate = await Candidate.findOne({ _id: id, organizationId }).lean();

  if (candidate === null) {
    throw new ApiError(404, 'Candidate not found');
  }

  const assessment = await Assessment.findOne({
    candidateId: id,
    organizationId,
  }).lean();

  res.status(200).json({
    success: true,
    candidate: {
      ...candidate,
      rawResumeText: candidate.rawResumeText ?? null,
      aiSummary: candidate.aiSummary ?? null,
      assessment: assessment ?? null,
      meetingLink: resolveCandidateMeetingLink(candidate),
      interviewerMeetingLink: resolveInterviewerMeetingLink(candidate),
    },
  });
});

export const updateCandidateStatus = asyncHandler(async (req, res) => {
  const organizationId = getOrganizationId(req);
  const { id } = req.params;

  const parsed = z
    .object({
      status: candidateStatusSchema,
      feedback: z.string().optional(),
    })
    .safeParse(req.body);

  if (typeof id !== 'string' || !mongoose.isValidObjectId(id)) {
    throw new ApiError(404, 'Candidate not found');
  }

  if (!parsed.success) {
    throw new ApiError(400, 'Invalid status');
  }

  const candidate = await Candidate.findOneAndUpdate(
    { _id: id, organizationId },
    { status: parsed.data.status },
    { new: true },
  );

  if (candidate === null) {
    throw new ApiError(404, 'Candidate not found');
  }

  const emailStatuses: CandidateStatus[] = [
    'shortlisted',
    'test_sent',
    'interview_scheduled',
    'selected',
    'rejected',
  ];

  if (emailStatuses.includes(parsed.data.status)) {
    await triggerStatusEmail(
      candidate,
      parsed.data.status,
      organizationId,
      parsed.data.feedback,
    );
  }

  res.status(200).json({ success: true, candidate: candidate.toObject() });
});

export const getDashboardStats = asyncHandler(async (req, res) => {
  const organizationId = getOrganizationId(req);
  const aggregates = await fetchDashboardAggregates(organizationId);

  res.status(200).json({
    success: true,
    stats: aggregates,
  });
});

/** Legacy shape consumed by the existing frontend dashboard. */
export const getCandidateMetrics = asyncHandler(async (req, res) => {
  const organizationId = getOrganizationId(req);
  const aggregates = await fetchDashboardAggregates(organizationId);

  res.status(200).json({
    success: true,
    metrics: {
      totalApplications: aggregates.totalApplications,
      activePositions: aggregates.activeJobPositions,
      averageCandidateScore: aggregates.averageMatchScore,
      completedAssessments: aggregates.completedAssessments,
    },
  });
});

export const generateAssessmentForCandidate = asyncHandler(async (req, res) => {
  const organizationId = getOrganizationId(req);
  const { id } = req.params;

  if (typeof id !== 'string' || !mongoose.isValidObjectId(id)) {
    throw new ApiError(404, 'Candidate not found');
  }

  await generateCustomTest(id, organizationId);

  res.status(201).json({
    success: true,
    message: 'Assessment generated and candidate notified',
  });
});

export const createScheduleInvite = asyncHandler(async (req, res) => {
  const organizationId = getOrganizationId(req);
  const { id } = req.params;

  if (typeof id !== 'string' || !mongoose.isValidObjectId(id)) {
    throw new ApiError(404, 'Candidate not found');
  }

  const scheduleToken = crypto.randomBytes(32).toString('hex');

  const candidate = await Candidate.findOneAndUpdate(
    { _id: id, organizationId, status: 'test_completed' },
    { scheduleToken },
    { new: true },
  );

  if (candidate === null) {
    throw new ApiError(
      404,
      'Candidate not found or not eligible for scheduling',
    );
  }

  const jobTitle = await resolveJobTitle(organizationId, candidate.jobId);

  await emailService.sendInterviewInvite(
    candidate.email,
    candidate.name,
    scheduleToken,
    jobTitle,
  );

  res.status(200).json({
    success: true,
    scheduleToken,
    scheduleUrl: `${env.ORIGIN}/candidate/schedule/${scheduleToken}`,
  });
});
