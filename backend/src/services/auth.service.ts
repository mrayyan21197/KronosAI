import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { z } from 'zod';
import { env } from '../config/env';
import { ApiError } from '../utils/ApiError';

const SALT_ROUNDS = 10;
export const SESSION_TOKEN_EXPIRY = '30m';
export const SESSION_COOKIE_MAX_AGE_MS = 30 * 60 * 1000;

export interface AuthTokenPayload {
  userId: string;
  organizationId: string;
  role: string;
}

const tokenPayloadSchema = z.object({
  userId: z.string(),
  organizationId: z.string(),
  role: z.string(),
});

export async function hashPassword(plain: string): Promise<string> {
  return bcrypt.hash(plain, SALT_ROUNDS);
}

export async function comparePassword(
  plain: string,
  hash: string,
): Promise<boolean> {
  return bcrypt.compare(plain, hash);
}

export function generateToken(payload: AuthTokenPayload): string {
  return jwt.sign(payload, env.JWT_SECRET, {
    expiresIn: SESSION_TOKEN_EXPIRY,
  });
}

export function verifyToken(token: string): AuthTokenPayload {
  try {
    const decoded = jwt.verify(token, env.JWT_SECRET);
    const result = tokenPayloadSchema.safeParse(decoded);

    if (!result.success) {
      throw new ApiError(401, 'Unauthorized');
    }

    return result.data;
  } catch (error) {
    if (error instanceof ApiError) {
      throw error;
    }

    throw new ApiError(401, 'Unauthorized');
  }
}
