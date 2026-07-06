import { Resend } from 'resend';
import { env } from '../config/env';
import { ApiError } from '../utils/ApiError';

const MOCK_API_KEYS = new Set(['mock', 'test', 'fake', 'placeholder', '']);

export function isResendConfigured(): boolean {
  const key = env.RESEND_API_KEY;
  return (
    key !== undefined &&
    key.length > 0 &&
    !MOCK_API_KEYS.has(key.toLowerCase()) &&
    key !== 're_your_resend_api_key_here'
  );
}

export function getResendClient(): Resend {
  if (!isResendConfigured()) {
    throw new ApiError(502, 'RESEND_API_KEY is not configured');
  }

  return new Resend(env.RESEND_API_KEY);
}
