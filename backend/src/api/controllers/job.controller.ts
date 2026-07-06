import type { Request } from 'express';
import mongoose from 'mongoose';
import { z } from 'zod';
import { Job, type JobStatus } from '../../models/Job.model';
import { generateEmbedding } from '../../services/ai.service';
import { ApiError } from '../../utils/ApiError';
import { asyncHandler } from '../../utils/asyncHandler';

const createJobSchema = z.object({
  title: z.string().min(1, { error: 'title is required' }),
  description: z.string().min(1, { error: 'description is required' }),
  requirements: z.string().min(1, { error: 'requirements is required' }),
  durationInDays: z
    .number({
      error: 'durationInDays is required',
    })
    .int({ error: 'durationInDays must be an integer' })
    .positive({ error: 'durationInDays must be a positive number' }),
  assignedInterviewerEmail: z.string().email({
    error: 'assignedInterviewerEmail must be a valid email',
  }),
});

const jobStatusSchema = z.enum(['open', 'closed']);

function getOrganizationId(req: Request): string {
  if (req.organizationId === undefined) {
    throw new ApiError(401, 'Unauthorized');
  }

  return req.organizationId;
}

function buildEmbeddingText(
  title: string,
  description: string,
  requirements: string,
): string {
  return `${title}\n\n${description}\n\n${requirements}`;
}

function calculateExpiresAt(durationInDays: number): Date {
  const expiresAt = new Date();
  expiresAt.setDate(expiresAt.getDate() + durationInDays);
  return expiresAt;
}

export const createJob = asyncHandler(async (req, res) => {
  const parsed = createJobSchema.safeParse(req.body);

  if (!parsed.success) {
    const message = parsed.error.issues[0]?.message ?? 'Invalid request body';
    throw new ApiError(400, message);
  }

  const {
    title,
    description,
    requirements,
    durationInDays,
    assignedInterviewerEmail,
  } = parsed.data;

  const embedding = await generateEmbedding(
    buildEmbeddingText(title, description, requirements),
  );

  const job = await Job.create({
    organizationId: getOrganizationId(req),
    title,
    description,
    requirements,
    expiresAt: calculateExpiresAt(durationInDays),
    assignedInterviewerEmail,
    embedding,
  });

  res.status(201).json({
    success: true,
    job: job.toObject(),
  });
});

export const getJobs = asyncHandler(async (req, res) => {
  const organizationId = getOrganizationId(req);
  const filter: {
    organizationId: string;
    status?: JobStatus;
  } = {
    organizationId,
  };

  if (req.query.status !== undefined) {
    const parsedStatus = jobStatusSchema.safeParse(req.query.status);

    if (!parsedStatus.success) {
      throw new ApiError(400, 'status must be open or closed');
    }

    filter.status = parsedStatus.data;
  }

  const jobs = await Job.find(filter).sort({ createdAt: -1 });

  res.status(200).json({
    success: true,
    jobs,
  });
});

export const getJobById = asyncHandler(async (req, res) => {
  const organizationId = getOrganizationId(req);
  const { id } = req.params;

  if (typeof id !== 'string' || !mongoose.isValidObjectId(id)) {
    throw new ApiError(404, 'Job not found');
  }

  const job = await Job.findOne({
    _id: id,
    organizationId,
  });

  if (job === null) {
    throw new ApiError(404, 'Job not found');
  }

  res.status(200).json({
    success: true,
    job: job.toObject(),
  });
});

export const toggleJobStatus = asyncHandler(async (req, res) => {
  const organizationId = getOrganizationId(req);
  const { id } = req.params;

  if (typeof id !== 'string' || !mongoose.isValidObjectId(id)) {
    throw new ApiError(404, 'Job not found');
  }

  const job = await Job.findOne({
    _id: id,
    organizationId,
  });

  if (job === null) {
    throw new ApiError(404, 'Job not found');
  }

  job.status = job.status === 'open' ? 'closed' : 'open';
  await job.save();

  res.status(200).json({
    success: true,
    job: job.toObject(),
  });
});
