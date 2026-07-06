import type { Request, Response } from 'express';
import { env } from '../../config/env';
import { processResendReceivedEmail } from '../../services/inbound-email.service';
import { getResendClient } from '../../services/resend.client';
import { ApiError } from '../../utils/ApiError';
import { asyncHandler } from '../../utils/asyncHandler';

type EmailReceivedEvent = {
  type: string;
  data?: {
    email_id?: string;
  };
};

function getSvixHeader(req: Request, name: string): string | undefined {
  const value = req.headers[name];

  if (typeof value === 'string') {
    return value;
  }

  if (Array.isArray(value) && typeof value[0] === 'string') {
    return value[0];
  }

  return undefined;
}

function verifyResendWebhookPayload(
  payload: string,
  req: Request,
): EmailReceivedEvent {
  const webhookSecret = env.RESEND_WEBHOOK_SECRET;

  if (webhookSecret === undefined || webhookSecret.length === 0) {
    if (env.NODE_ENV === 'production') {
      throw new ApiError(500, 'RESEND_WEBHOOK_SECRET is required in production');
    }

    console.warn(
      '[resend-webhook] RESEND_WEBHOOK_SECRET not set — skipping signature verification (development only)',
    );

    return JSON.parse(payload) as EmailReceivedEvent;
  }

  const id = getSvixHeader(req, 'svix-id');
  const timestamp = getSvixHeader(req, 'svix-timestamp');
  const signature = getSvixHeader(req, 'svix-signature');

  if (
    id === undefined ||
    timestamp === undefined ||
    signature === undefined
  ) {
    throw new ApiError(400, 'Missing Svix webhook headers');
  }

  try {
    return getResendClient().webhooks.verify({
      payload,
      headers: { id, timestamp, signature },
      webhookSecret,
    }) as EmailReceivedEvent;
  } catch (error) {
    throw new ApiError(
      400,
      error instanceof Error ? error.message : 'Invalid webhook signature',
    );
  }
}

/**
 * Resend inbound email webhook (`email.received`).
 * Must be mounted with `express.raw({ type: 'application/json' })` before `express.json()`.
 *
 * @see https://resend.com/docs/dashboard/receiving/introduction
 */
export const handleResendInboundWebhook = asyncHandler(
  async (req: Request, res: Response) => {
    if (!Buffer.isBuffer(req.body)) {
      throw new ApiError(400, 'Invalid webhook payload');
    }

    const payload = req.body.toString('utf8');
    const event = verifyResendWebhookPayload(payload, req);

    if (event.type !== 'email.received') {
      res.status(200).json({ success: true, message: 'Event ignored' });
      return;
    }

    const emailId = event.data?.email_id;

    if (typeof emailId !== 'string' || emailId.length === 0) {
      throw new ApiError(400, 'Missing email_id in webhook payload');
    }

    const outcome = await processResendReceivedEmail(emailId);

    if (outcome === 'skipped_duplicate') {
      res.status(200).json({
        success: true,
        message: 'Email already processed — duplicate webhook ignored',
      });
      return;
    }

    res.status(202).json({
      success: true,
      message:
        outcome === 'reprocessed'
          ? 'Resume reprocessed'
          : 'Resume queued for processing',
    });
  },
);
