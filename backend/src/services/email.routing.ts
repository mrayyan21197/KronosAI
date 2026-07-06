import { env } from '../config/env';

const RESEND_SANDBOX_FROM = 'onboarding@resend.dev';

export function resolveSandboxRecipient(): string | null {
  const recipient = env.EMAIL_SANDBOX_RECIPIENT?.trim().toLowerCase();

  if (recipient !== undefined && recipient.length > 0) {
    return recipient;
  }

  return null;
}

export function isResendSandboxMode(): boolean {
  const from = (env.EMAIL_FROM ?? RESEND_SANDBOX_FROM).toLowerCase();
  return from === RESEND_SANDBOX_FROM || from.endsWith('@resend.dev');
}

export type OutboundEmailTarget = {
  to: string;
  intendedTo: string;
  rerouted: boolean;
};

export function resolveOutboundEmail(intendedTo: string): OutboundEmailTarget {
  const normalizedIntended = intendedTo.trim().toLowerCase();
  const sandboxRecipient = resolveSandboxRecipient();

  if (sandboxRecipient !== null && isResendSandboxMode()) {
    return {
      to: sandboxRecipient,
      intendedTo: normalizedIntended,
      rerouted: sandboxRecipient !== normalizedIntended,
    };
  }

  return {
    to: normalizedIntended,
    intendedTo: normalizedIntended,
    rerouted: false,
  };
}

/** Default interviewer when a job has no assignee — uses sandbox inbox in dev. */
export function resolveDefaultInterviewerEmail(): string {
  return resolveSandboxRecipient() ?? 'interviewer@company.com';
}

export function applySandboxSubjectPrefix(
  subject: string,
  intendedTo: string,
  rerouted: boolean,
): string {
  if (!rerouted) {
    return subject;
  }

  return `[TEST → ${intendedTo}] ${subject}`;
}

export function applySandboxHtmlBanner(
  html: string,
  intendedTo: string,
  rerouted: boolean,
): string {
  if (!rerouted) {
    return html;
  }

  const banner = `<div style="margin: 0 0 20px; padding: 12px 16px; background: #fff8e6; border: 1px solid #f0d98c; border-radius: 8px; font-size: 13px; color: #5c4a00;">
    <strong>Resend sandbox:</strong> This message was delivered to your verified test inbox instead of <strong>${intendedTo}</strong>.
  </div>`;

  return html.replace(/<body([^>]*)>/i, `<body$1>${banner}`);
}
