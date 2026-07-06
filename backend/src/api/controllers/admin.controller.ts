import type { Request } from 'express';
import mongoose from 'mongoose';
import { z } from 'zod';
import { isRedisReady, redis } from '../../config/redis';
import { Candidate } from '../../models/Candidate.model';
import { Job } from '../../models/Job.model';
import { Organization } from '../../models/Organization.model';
import {
  appendPlatformLog,
  PlatformLog,
} from '../../models/PlatformLog.model';
import { User } from '../../models/User.model';
import { hashPassword } from '../../services/auth.service';
import { reprocessStuckParsingCandidates } from '../../services/inbound-email.service';
import { ApiError } from '../../utils/ApiError';
import { asyncHandler } from '../../utils/asyncHandler';
import { Queue } from 'bullmq';

const provisionTenantSchema = z.object({
  organizationName: z.string().min(1, { error: 'organizationName is required' }),
  slug: z
    .string()
    .min(1, { error: 'slug is required' })
    .regex(/^[a-z0-9-]+$/, {
      error: 'slug must be lowercase letters, numbers, and hyphens only',
    }),
  scoringThreshold: z
    .number()
    .min(0, { error: 'scoringThreshold must be at least 0' })
    .max(100, { error: 'scoringThreshold must be at most 100' }),
  adminName: z.string().min(1, { error: 'adminName is required' }),
  adminEmail: z.string().email({ error: 'adminEmail must be a valid email' }),
  adminPassword: z
    .string()
    .min(8, { error: 'adminPassword must be at least 8 characters' }),
});

const createHrUserSchema = z.object({
  organizationId: z.string().min(1, { error: 'organizationId is required' }),
  name: z.string().min(1, { error: 'name is required' }),
  email: z.string().email({ error: 'email must be a valid email' }),
  password: z
    .string()
    .min(8, { error: 'password must be at least 8 characters' }),
  role: z.enum(['hr', 'manager'], {
    error: 'role must be hr or manager',
  }),
});

function isDuplicateKeyError(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    error.code === 11000
  );
}

function formatLogTimestamp(date: Date): string {
  return date.toISOString().slice(11, 19);
}

async function getQueueActiveCount(): Promise<number> {
  if (!isRedisReady()) {
    return 0;
  }

  try {
    const queue = new Queue('resume-queue', {
      connection: redis as never,
    });
    const counts = await queue.getJobCounts('active', 'waiting', 'delayed');
    await queue.close();
    return (
      (counts.active ?? 0) + (counts.waiting ?? 0) + (counts.delayed ?? 0)
    );
  } catch {
    return 0;
  }
}

export const getAdminMetrics = asyncHandler(async (_req, res) => {
  const [tenantCount, globalCandidates, queueRuntimes] = await Promise.all([
    Organization.countDocuments(),
    Candidate.countDocuments(),
    getQueueActiveCount(),
  ]);

  res.status(200).json({
    success: true,
    metrics: {
      provisionedTenants: tenantCount,
      globalIngestedResumes: globalCandidates,
      activeBullmqQueueRuntimes: queueRuntimes,
    },
  });
});

export const getAdminTenants = asyncHandler(async (_req, res) => {
  const organizations = await Organization.find().sort({ createdAt: -1 }).lean();

  const tenants = await Promise.all(
    organizations.map(async (org) => {
      const rootUser = await User.findOne({
        organizationId: org._id,
      })
        .sort({ createdAt: 1 })
        .select('email name role')
        .lean();

      const activeVacancies = await Job.countDocuments({
        organizationId: org._id,
        status: 'open',
      });

      return {
        _id: org._id.toString(),
        name: org.name,
        slug: org.slug,
        createdAt: org.createdAt,
        scoringThreshold: org.scoringThreshold,
        piiScrubbingEnabled: org.piiScrubbingEnabled,
        rootHrEmail: rootUser?.email ?? '—',
        rootHrName: rootUser?.name ?? '—',
        activeVacancies,
      };
    }),
  );

  res.status(200).json({
    success: true,
    tenants,
  });
});

export const getAdminTenantDetail = asyncHandler(async (req, res) => {
  const { id } = req.params;

  if (typeof id !== 'string' || !mongoose.isValidObjectId(id)) {
    throw new ApiError(404, 'Tenant not found');
  }

  const organization = await Organization.findById(id).lean();

  if (organization === null) {
    throw new ApiError(404, 'Tenant not found');
  }

  const [totalCandidates, parsedCandidates, openJobs] = await Promise.all([
    Candidate.countDocuments({ organizationId: id }),
    Candidate.countDocuments({
      organizationId: id,
      rawResumeText: { $exists: true, $nin: [null, ''] },
    }),
    Job.countDocuments({ organizationId: id, status: 'open' }),
  ]);

  res.status(200).json({
    success: true,
    detail: {
      organizationId: id,
      slug: organization.slug,
      totalCandidates,
      parsedPdfExtractions: parsedCandidates,
      openRouterRequestsEstimate: parsedCandidates * 2 + totalCandidates,
      activeVacancies: openJobs,
    },
  });
});

export const getAdminLogs = asyncHandler(async (_req, res) => {
  const logs = await PlatformLog.find()
    .sort({ createdAt: -1 })
    .limit(100)
    .lean();

  res.status(200).json({
    success: true,
    logs: logs.map((entry) => ({
      _id: entry._id.toString(),
      message: entry.message,
      timestamp: formatLogTimestamp(entry.createdAt),
      createdAt: entry.createdAt,
    })),
  });
});

export const provisionTenant = asyncHandler(async (req, res) => {
  const parsed = provisionTenantSchema.safeParse(req.body);

  if (!parsed.success) {
    const message = parsed.error.issues[0]?.message ?? 'Invalid request body';
    throw new ApiError(400, message);
  }

  const {
    organizationName,
    slug,
    scoringThreshold,
    adminName,
    adminEmail,
    adminPassword,
  } = parsed.data;

  const passwordHash = await hashPassword(adminPassword);

  let organization;

  try {
    organization = await Organization.create({
      name: organizationName,
      slug: slug.toLowerCase(),
      scoringThreshold,
    });
  } catch (error) {
    if (isDuplicateKeyError(error)) {
      throw new ApiError(409, 'An organization with this slug already exists');
    }
    throw error;
  }

  try {
    const user = await User.create({
      organizationId: organization._id,
      email: adminEmail.toLowerCase(),
      passwordHash,
      name: adminName,
      role: 'hr',
    });

    const logMessage = `PROVISION: New Tenant '${organization.slug}' with HR account ${adminEmail}`;
    await appendPlatformLog(logMessage);

    const { passwordHash: _passwordHash, ...publicUser } = user.toObject();

    res.status(201).json({
      success: true,
      organization: organization.toObject(),
      user: publicUser,
    });
  } catch (error) {
    await Organization.findByIdAndDelete(organization._id);

    if (isDuplicateKeyError(error)) {
      throw new ApiError(409, 'Email is already registered');
    }

    throw error;
  }
});

export const createHrUser = asyncHandler(async (req, res) => {
  const parsed = createHrUserSchema.safeParse(req.body);

  if (!parsed.success) {
    const message = parsed.error.issues[0]?.message ?? 'Invalid request body';
    throw new ApiError(400, message);
  }

  const { organizationId, name, email, password, role } = parsed.data;

  if (!mongoose.isValidObjectId(organizationId)) {
    throw new ApiError(404, 'Organization not found');
  }

  const organization = await Organization.findById(organizationId);

  if (organization === null) {
    throw new ApiError(404, 'Organization not found');
  }

  const passwordHash = await hashPassword(password);

  try {
    const user = await User.create({
      organizationId: organization._id,
      email: email.toLowerCase(),
      passwordHash,
      name,
      role,
    });

    const logMessage = `ACCOUNT: ${role.toUpperCase()} user '${email}' created for tenant '${organization.slug}'`;
    await appendPlatformLog(logMessage);

    const { passwordHash: _passwordHash, ...publicUser } = user.toObject();

    res.status(201).json({
      success: true,
      user: publicUser,
    });
  } catch (error) {
    if (isDuplicateKeyError(error)) {
      throw new ApiError(409, 'Email is already registered');
    }

    throw error;
  }
});

export const getTenantUsers = asyncHandler(async (req, res) => {
  const { id } = req.params;

  if (typeof id !== 'string' || !mongoose.isValidObjectId(id)) {
    throw new ApiError(404, 'Tenant not found');
  }

  const organization = await Organization.findById(id).lean();

  if (organization === null) {
    throw new ApiError(404, 'Tenant not found');
  }

  const users = await User.find({ organizationId: id })
    .select('name email role createdAt')
    .sort({ createdAt: -1 })
    .lean();

  res.status(200).json({
    success: true,
    users: users.map((user) => ({
      _id: user._id.toString(),
      name: user.name,
      email: user.email,
      role: user.role,
      createdAt: user.createdAt,
    })),
  });
});

export const reprocessStuckResumes = asyncHandler(async (_req, res) => {
  const result = await reprocessStuckParsingCandidates();

  await appendPlatformLog(
    `Reprocessed stuck resumes: ${result.processed}/${result.attempted} succeeded`,
  );

  res.status(200).json({
    success: true,
    result,
  });
});
