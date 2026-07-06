import { env } from '../config/env';
import { ApiError } from '../utils/ApiError';
import {
  applySandboxHtmlBanner,
  applySandboxSubjectPrefix,
  resolveOutboundEmail,
} from './email.routing';
import { getResendClient, isResendConfigured } from './resend.client';

const DEFAULT_FROM = 'onboarding@resend.dev';
const ASSESSMENT_DURATION_MINUTES = 45;

function buildAssessmentUrl(token: string): string {
  return `${env.ORIGIN}/candidate/assessment/${token}`;
}

function resolveFromAddress(): string {
  return env.EMAIL_FROM ?? DEFAULT_FROM;
}

function isDevFallback(): boolean {
  return !isResendConfigured();
}

function buildAssessmentHtml(
  candidateName: string,
  jobTitle: string,
  organizationName: string,
  assessmentUrl: string,
): string {
  return `<!DOCTYPE html>
<html>
<head><meta charset="utf-8"><title>You're Shortlisted</title></head>
<body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; line-height: 1.65; color: #0a0a0a; background: #fafaf8; margin: 0; padding: 32px 16px;">
  <div style="max-width: 600px; margin: 0 auto; background: #ffffff; border: 1px solid #e5e5e0; border-radius: 24px; overflow: hidden; box-shadow: 0 12px 40px rgba(10,10,10,0.06);">
    <div style="background: #0a0a0a; padding: 32px 28px;">
      <p style="margin: 0 0 8px; font-size: 11px; font-weight: 700; letter-spacing: 0.2em; text-transform: uppercase; color: #1351AA;">${organizationName}</p>
      <h1 style="color: #fafaf8; margin: 0; font-size: 26px; font-weight: 800; letter-spacing: -0.02em;">Congratulations — You're Shortlisted</h1>
      <p style="color: rgba(250,250,248,0.85); margin: 10px 0 0; font-size: 15px;">${jobTitle}</p>
    </div>
    <div style="padding: 32px 28px;">
      <p style="margin: 0 0 16px;">Hi <strong>${candidateName}</strong>,</p>
      <p style="margin: 0 0 16px; color: #333;">
        Thank you for applying. After reviewing your profile, our hiring team has <strong>shortlisted you</strong> to advance in the process for the <strong>${jobTitle}</strong> role at <strong>${organizationName}</strong>.
      </p>
      <p style="margin: 0 0 16px; color: #333;">
        The next step is a tailored technical assessment designed around your background and this position. Please complete it in one sitting — we recommend setting aside <strong>${ASSESSMENT_DURATION_MINUTES} minutes</strong> of uninterrupted time.
      </p>
      <div style="background: #fafaf8; border: 1px solid #e5e5e0; border-radius: 16px; padding: 20px; margin: 24px 0;">
        <p style="margin: 0 0 8px; font-size: 11px; font-weight: 700; letter-spacing: 0.15em; text-transform: uppercase; color: #737373;">Before you begin</p>
        <ul style="margin: 0; padding-left: 18px; color: #333; font-size: 14px;">
          <li>Allow approximately <strong>${ASSESSMENT_DURATION_MINUTES} minutes</strong></li>
          <li>Use a stable internet connection</li>
          <li>Answer in your own words — assessments are reviewed individually</li>
          <li>This link is unique to you; do not share it</li>
        </ul>
      </div>
      <p style="margin: 28px 0; text-align: center;">
        <a href="${assessmentUrl}" style="display: inline-block; background: #0a0a0a; color: #fafaf8; text-decoration: none; padding: 16px 32px; border-radius: 999px; font-size: 13px; font-weight: 700; letter-spacing: 0.08em; text-transform: uppercase;">Start Assessment</a>
      </p>
      <p style="font-size: 13px; color: #737373; word-break: break-all;">
        Or open this link: <a href="${assessmentUrl}" style="color: #1351AA;">${assessmentUrl}</a>
      </p>
      <p style="font-size: 13px; color: #888; margin-top: 28px; margin-bottom: 0;">
        If you have questions, reply to this email. We look forward to reviewing your responses.
      </p>
    </div>
  </div>
</body>
</html>`;
}

function buildAssessmentPlainText(
  candidateName: string,
  jobTitle: string,
  organizationName: string,
  assessmentUrl: string,
): string {
  return `Hi ${candidateName},

Congratulations — you have been shortlisted for the ${jobTitle} role at ${organizationName}.

Please complete your technical assessment within the next few days. Set aside about ${ASSESSMENT_DURATION_MINUTES} minutes in one sitting.

Start here: ${assessmentUrl}

This link is unique to you. Do not share it with anyone.

Best regards,
${organizationName} Hiring Team`;
}

function buildInterviewHtml(
  candidateName: string,
  jobTitle: string,
  scheduleUrl: string,
): string {
  return `<!DOCTYPE html>
<html>
<head><meta charset="utf-8"><title>Interview Invitation</title></head>
<body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; line-height: 1.6; color: #1a1a2e; max-width: 600px; margin: 0 auto; padding: 24px;">
  <div style="background: linear-gradient(135deg, #11998e 0%, #38ef7d 100%); padding: 32px; border-radius: 12px 12px 0 0;">
    <h1 style="color: #fff; margin: 0; font-size: 24px;">Interview Invitation</h1>
    <p style="color: rgba(255,255,255,0.9); margin: 8px 0 0;">${jobTitle}</p>
  </div>
  <div style="background: #fff; padding: 32px; border: 1px solid #e8e8ef; border-top: none; border-radius: 0 0 12px 12px;">
    <p>Hi <strong>${candidateName}</strong>,</p>
    <p>Great news! You have been invited to schedule an interview for the <strong>${jobTitle}</strong> position.</p>
    <p>Please use the link below to select a time slot that works best for you:</p>
    <p style="margin: 28px 0;">
      <a href="${scheduleUrl}" style="display: inline-block; background: #11998e; color: #fff; text-decoration: none; padding: 14px 28px; border-radius: 8px; font-weight: 600;">Schedule Interview</a>
    </p>
    <p style="font-size: 13px; color: #666;">Or copy this link: <a href="${scheduleUrl}">${scheduleUrl}</a></p>
  </div>
</body>
</html>`;
}

function buildOutcomeHtml(
  candidateName: string,
  status: 'selected' | 'rejected',
  feedback?: string,
): string {
  const isSelected = status === 'selected';
  const headerColor = isSelected
    ? 'linear-gradient(135deg, #11998e 0%, #38ef7d 100%)'
    : 'linear-gradient(135deg, #434343 0%, #000000 100%)';
  const headline = isSelected
    ? 'Congratulations — You\'ve Been Selected!'
    : 'Application Update';
  const bodyText = isSelected
    ? `We are delighted to inform you that you have been <strong>selected</strong> for the next stage of our hiring process. Our team will be in touch shortly with further details.`
    : `Thank you for your interest and the time you invested in our hiring process. After careful consideration, we have decided to move forward with other candidates at this time.`;

  const feedbackBlock =
    feedback !== undefined && feedback.length > 0
      ? `<div style="background: #f8f9fa; border-left: 4px solid #667eea; padding: 16px; margin: 24px 0; border-radius: 0 8px 8px 0;">
           <p style="margin: 0 0 8px; font-weight: 600; font-size: 13px; text-transform: uppercase; color: #667eea;">Feedback</p>
           <p style="margin: 0; color: #444;">${feedback}</p>
         </div>`
      : '';

  return `<!DOCTYPE html>
<html>
<head><meta charset="utf-8"><title>${headline}</title></head>
<body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; line-height: 1.6; color: #1a1a2e; max-width: 600px; margin: 0 auto; padding: 24px;">
  <div style="background: ${headerColor}; padding: 32px; border-radius: 12px 12px 0 0;">
    <h1 style="color: #fff; margin: 0; font-size: 24px;">${headline}</h1>
  </div>
  <div style="background: #fff; padding: 32px; border: 1px solid #e8e8ef; border-top: none; border-radius: 0 0 12px 12px;">
    <p>Hi <strong>${candidateName}</strong>,</p>
    <p>${bodyText}</p>
    ${feedbackBlock}
    <p style="font-size: 13px; color: #888; margin-top: 32px;">We appreciate your interest and wish you all the best.</p>
  </div>
</body>
</html>`;
}

type EmailAttachment = {
  filename: string;
  content: string;
  contentType?: string;
};

function logDevEmail(
  type: string,
  to: string,
  subject: string,
  html: string,
  variables: Record<string, string>,
): void {
  const border = '═'.repeat(72);
  const separator = '─'.repeat(72);

  console.log(`\n╔${border}╗`);
  console.log(`║  [EMAIL DEV MODE] ${type.padEnd(52)}║`);
  console.log(`╠${separator}╣`);
  console.log(`║  To:      ${to}`);
  console.log(`║  Subject: ${subject}`);
  console.log(`╠${separator}╣`);
  console.log('║  Variables:');
  for (const [key, value] of Object.entries(variables)) {
    console.log(`║    ${key}: ${value}`);
  }
  console.log(`╠${separator}╣`);
  console.log('║  HTML Body:');
  console.log(html);
  if (variables.icsAttachment === 'true') {
    console.log('║  Attachment: interview.ics (calendar invite)');
  }
  if (variables.googleCalendarUrl !== undefined) {
    console.log(`║  Google Calendar: ${variables.googleCalendarUrl}`);
  }
  console.log(`╚${border}╝\n`);
}

async function dispatchEmail(
  type: string,
  to: string,
  subject: string,
  html: string,
  variables: Record<string, string>,
  options?: {
    text?: string;
    attachments?: EmailAttachment[];
  },
): Promise<void> {
  const {
    to: outboundTo,
    intendedTo,
    rerouted,
  } = resolveOutboundEmail(to);
  const outboundSubject = applySandboxSubjectPrefix(subject, intendedTo, rerouted);
  const outboundHtml = applySandboxHtmlBanner(html, intendedTo, rerouted);

  if (isDevFallback()) {
    logDevEmail(type, outboundTo, outboundSubject, outboundHtml, {
      ...variables,
      ...(rerouted ? { intendedRecipient: intendedTo } : {}),
    });
    return;
  }

  const { data, error } = await getResendClient().emails.send({
    from: resolveFromAddress(),
    to: outboundTo,
    subject: outboundSubject,
    html: outboundHtml,
    ...(options?.text !== undefined ? { text: options.text } : {}),
    ...(options?.attachments !== undefined && options.attachments.length > 0
      ? {
          attachments: options.attachments.map((attachment) => ({
            filename: attachment.filename,
            content: attachment.content,
            content_type:
              attachment.contentType ?? 'application/octet-stream',
          })),
        }
      : {}),
  });

  if (error !== null && error !== undefined) {
    console.error(
      `[email] Failed to send ${type} to ${outboundTo}${rerouted ? ` (intended: ${intendedTo})` : ''}:`,
      error.message,
    );
    throw new ApiError(502, `Failed to send email: ${error.message}`);
  }

  console.log(
    `[email] ${type} sent to ${outboundTo}${rerouted ? ` (sandbox; intended ${intendedTo})` : ''}${data?.id !== undefined ? ` (id: ${data.id})` : ''}`,
  );
}

function buildInterviewConfirmationHtml(
  recipientName: string,
  jobTitle: string,
  interviewTimeIso: string,
  meetingLink: string,
  isInterviewer: boolean,
  googleCalendarUrl?: string,
): string {
  const formatted = new Date(interviewTimeIso).toUTCString();
  const calendarBlock =
    googleCalendarUrl !== undefined
      ? `<p style="margin: 20px 0;">
           <a href="${googleCalendarUrl}" style="display: inline-block; background: #2563eb; color: #fff; text-decoration: none; padding: 12px 20px; border-radius: 8px; font-weight: 600;">Add to Google Calendar</a>
         </p>
         <p style="font-size: 13px; color: #666;">A calendar invite (.ics) is also attached to this email for Outlook, Apple Calendar, and other apps.</p>`
      : '';

  return `<!DOCTYPE html>
<html>
<body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; line-height: 1.6; color: #1a1a2e; max-width: 600px; margin: 0 auto; padding: 24px;">
  <div style="background: linear-gradient(135deg, #0f766e 0%, #14b8a6 100%); padding: 32px; border-radius: 12px 12px 0 0;">
    <h1 style="color: #fff; margin: 0; font-size: 24px;">Interview Confirmed</h1>
    <p style="color: rgba(255,255,255,0.9); margin: 8px 0 0;">${jobTitle}</p>
  </div>
  <div style="background: #fff; padding: 32px; border: 1px solid #e8e8ef; border-top: none; border-radius: 0 0 12px 12px;">
    <p>Hi <strong>${recipientName}</strong>,</p>
    <p>${isInterviewer ? 'A candidate has booked a technical interview with you.' : 'Your technical interview has been scheduled.'}</p>
    <p><strong>When:</strong> ${formatted} (UTC)</p>
    ${
      isInterviewer
        ? `<p style="margin: 16px 0; padding: 14px 16px; background: #f0fdfa; border-radius: 8px; font-size: 14px; color: #134e4a;">
             <strong>Host link:</strong> Use the button below to join as the meeting moderator. Join before the candidate so you can admit them from the waiting room.
           </p>`
        : `<p style="margin: 16px 0; padding: 14px 16px; background: #f8fafc; border-radius: 8px; font-size: 14px; color: #334155;">
             You may be placed in a waiting room until the interviewer admits you to the call.
           </p>`
    }
    <p style="margin: 28px 0;">
      <a href="${meetingLink}" style="display: inline-block; background: #0f766e; color: #fff; text-decoration: none; padding: 14px 28px; border-radius: 8px; font-weight: 600;">Join Video Meeting</a>
    </p>
    <p style="font-size: 13px; color: #666;">Meeting link: <a href="${meetingLink}">${meetingLink}</a></p>
    ${calendarBlock}
  </div>
</body>
</html>`;
}

class EmailService {
  async sendAssessmentInvite(
    to: string,
    candidateName: string,
    token: string,
    jobTitle: string,
    organizationName = 'Our team',
  ): Promise<void> {
    const assessmentUrl = buildAssessmentUrl(token);
    const subject = `You're shortlisted — ${jobTitle} assessment (${ASSESSMENT_DURATION_MINUTES} min)`;
    const html = buildAssessmentHtml(
      candidateName,
      jobTitle,
      organizationName,
      assessmentUrl,
    );
    const text = buildAssessmentPlainText(
      candidateName,
      jobTitle,
      organizationName,
      assessmentUrl,
    );

    await dispatchEmail(
      'Assessment Invite',
      to,
      subject,
      html,
      {
        candidateName,
        jobTitle,
        organizationName,
        token,
        assessmentUrl,
        durationMinutes: String(ASSESSMENT_DURATION_MINUTES),
      },
      { text },
    );
  }

  async sendInterviewInvite(
    to: string,
    candidateName: string,
    token: string,
    jobTitle: string,
  ): Promise<void> {
    const scheduleUrl = `${env.ORIGIN}/candidate/schedule/${token}`;
    const subject = `Interview Invitation — ${jobTitle}`;
    const html = buildInterviewHtml(candidateName, jobTitle, scheduleUrl);

    await dispatchEmail('Interview Invite', to, subject, html, {
      candidateName,
      jobTitle,
      token,
      scheduleUrl,
    });
  }

  async sendOutcomeEmail(
    to: string,
    candidateName: string,
    status: 'selected' | 'rejected',
    feedback?: string,
  ): Promise<void> {
    const subject =
      status === 'selected'
        ? 'Congratulations — You\'ve Been Selected!'
        : 'Application Update';
    const html = buildOutcomeHtml(candidateName, status, feedback);

    await dispatchEmail('Outcome', to, subject, html, {
      candidateName,
      status,
      ...(feedback !== undefined ? { feedback } : {}),
    });
  }

  async sendInterviewConfirmation(
    candidateEmail: string,
    candidateName: string,
    interviewerEmail: string,
    interviewTime: Date,
    candidateMeetingLink: string,
    interviewerMeetingLink: string,
    jobTitle: string,
    calendar?: {
      googleCalendarUrl: string;
      icsContent: string;
    },
  ): Promise<void> {
    const iso = interviewTime.toISOString();
    const icsBase64 = Buffer.from(
      calendar?.icsContent ?? '',
      'utf8',
    ).toString('base64');
    const attachments =
      calendar !== undefined && calendar.icsContent.length > 0
        ? [
            {
              filename: 'interview.ics',
              content: icsBase64,
              contentType: 'text/calendar; method=REQUEST',
            },
          ]
        : undefined;

    const dispatchOptions: {
      text?: string;
      attachments?: EmailAttachment[];
    } = {};

    if (attachments !== undefined) {
      dispatchOptions.attachments = attachments;
    }

    await dispatchEmail(
      'Interview Confirmation (Candidate)',
      candidateEmail,
      `Interview Confirmed — ${jobTitle}`,
      buildInterviewConfirmationHtml(
        candidateName,
        jobTitle,
        iso,
        candidateMeetingLink,
        false,
        calendar?.googleCalendarUrl,
      ),
      {
        candidateName,
        jobTitle,
        interviewTime: iso,
        meetingLink: candidateMeetingLink,
        ...(calendar !== undefined
          ? {
              googleCalendarUrl: calendar.googleCalendarUrl,
              icsAttachment: 'true',
            }
          : {}),
      },
      dispatchOptions,
    );

    const interviewerDispatchOptions: {
      text?: string;
      attachments?: EmailAttachment[];
    } = {};

    if (attachments !== undefined) {
      interviewerDispatchOptions.attachments = attachments;
    }

    await dispatchEmail(
      'Interview Confirmation (Interviewer)',
      interviewerEmail,
      `Interview Booked — ${candidateName} for ${jobTitle}`,
      buildInterviewConfirmationHtml(
        interviewerEmail.split('@')[0] ?? 'Interviewer',
        jobTitle,
        iso,
        interviewerMeetingLink,
        true,
        calendar?.googleCalendarUrl,
      ),
      {
        candidateName,
        jobTitle,
        interviewTime: iso,
        meetingLink: interviewerMeetingLink,
        ...(calendar !== undefined
          ? {
              googleCalendarUrl: calendar.googleCalendarUrl,
              icsAttachment: 'true',
            }
          : {}),
      },
      interviewerDispatchOptions,
    );
  }
}

export const emailService = new EmailService();
