import type { Response } from 'express';
import { z } from 'zod';
import { Organization } from '../../models/Organization.model';
import { User } from '../../models/User.model';
import { env } from '../../config/env';
import {
  comparePassword,
  generateToken,
  hashPassword,
  SESSION_COOKIE_MAX_AGE_MS,
} from '../../services/auth.service';
import { ApiError } from '../../utils/ApiError';
import { asyncHandler } from '../../utils/asyncHandler';

const signupSchema = z.object({
  organizationName: z.string().min(1, { error: 'organizationName is required' }),
  name: z.string().min(1, { error: 'name is required' }),
  email: z.string().email({ error: 'Invalid email address' }),
  password: z.string().min(8, { error: 'password must be at least 8 characters' }),
});

const loginSchema = z.object({
  email: z.string().email({ error: 'Invalid email address' }),
  password: z.string().min(1, { error: 'password is required' }),
});

const authCookieOptions = {
  httpOnly: true,
  sameSite: 'lax' as const,
  secure: env.NODE_ENV === 'production',
  maxAge: SESSION_COOKIE_MAX_AGE_MS,
};

function setAuthCookie(res: Response, token: string): void {
  res.cookie('token', token, authCookieOptions);
}

function clearAuthCookie(res: Response): void {
  res.clearCookie('token', {
    httpOnly: true,
    sameSite: 'lax',
    secure: env.NODE_ENV === 'production',
  });
}

function slugifyOrganizationName(name: string): string {
  return name
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
}

function isDuplicateKeyError(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    error.code === 11000
  );
}

export const signup = asyncHandler(async (req, res) => {
  const parsed = signupSchema.safeParse(req.body);

  if (!parsed.success) {
    const message = parsed.error.issues[0]?.message ?? 'Invalid request body';
    throw new ApiError(400, message);
  }

  const { organizationName, name, email, password } = parsed.data;
  const slug = slugifyOrganizationName(organizationName);

  if (slug.length === 0) {
    throw new ApiError(400, 'organizationName must contain valid characters');
  }

  const passwordHash = await hashPassword(password);

  let organization;
  try {
    organization = await Organization.create({
      name: organizationName,
      slug,
    });
  } catch (error) {
    if (isDuplicateKeyError(error)) {
      throw new ApiError(409, 'An organization with this name already exists');
    }
    throw error;
  }

  try {
    const user = await User.create({
      organizationId: organization._id,
      email,
      passwordHash,
      name,
      role: 'super_admin',
    });

    const token = generateToken({
      userId: user._id.toString(),
      organizationId: organization._id.toString(),
      role: user.role,
    });

    setAuthCookie(res, token);

    const { passwordHash: _passwordHash, ...publicUser } = user.toObject();

    res.status(201).json({
      success: true,
      user: publicUser,
      organization: organization.toObject(),
    });
  } catch (error) {
    await Organization.findByIdAndDelete(organization._id);

    if (isDuplicateKeyError(error)) {
      throw new ApiError(409, 'Email is already registered');
    }

    throw error;
  }
});

export const login = asyncHandler(async (req, res) => {
  const parsed = loginSchema.safeParse(req.body);

  if (!parsed.success) {
    const message = parsed.error.issues[0]?.message ?? 'Invalid request body';
    throw new ApiError(400, message);
  }

  const { email, password } = parsed.data;

  const user = await User.findOne({ email: email.toLowerCase() });

  if (user === null) {
    throw new ApiError(401, 'Invalid credentials');
  }

  const passwordMatches = await comparePassword(password, user.passwordHash);

  if (!passwordMatches) {
    throw new ApiError(401, 'Invalid credentials');
  }

  const organization = await Organization.findById(user.organizationId);

  if (organization === null) {
    throw new ApiError(401, 'Invalid credentials');
  }

  const token = generateToken({
    userId: user._id.toString(),
    organizationId: user.organizationId.toString(),
    role: user.role,
  });

  setAuthCookie(res, token);

  const { passwordHash: _passwordHash, ...publicUser } = user.toObject();

  res.status(200).json({
    success: true,
    user: publicUser,
    organization: organization.toObject(),
  });
});

export const logout = asyncHandler(async (_req, res) => {
  clearAuthCookie(res);

  res.status(200).json({
    success: true,
    message: 'Logged out',
  });
});

export const me = asyncHandler(async (req, res) => {
  const userId = req.user?.userId;

  if (userId === undefined) {
    throw new ApiError(401, 'Unauthorized');
  }

  const user = await User.findById(userId);

  if (user === null) {
    throw new ApiError(401, 'Unauthorized');
  }

  const organization = await Organization.findById(user.organizationId);

  if (organization === null) {
    throw new ApiError(401, 'Unauthorized');
  }

  const { passwordHash: _passwordHash, ...publicUser } = user.toObject();

  res.status(200).json({
    success: true,
    user: publicUser,
    organization: organization.toObject(),
  });
});
