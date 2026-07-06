import mongoose from 'mongoose';
import { Candidate } from '../models/Candidate.model';
import { Organization } from '../models/Organization.model';
import { ApiError } from '../utils/ApiError';
import { enqueueOrProcessResume } from './queue.service';
import { getResendClient } from './resend.client';

export function parseSenderAddress(from: string): { email: string; name: string } {
  const angleMatch = from.match(/^(?:"?([^"]*)"?\s*)?<([^>]+)>$/);

  if (angleMatch !== null) {
    const name = (angleMatch[1] ?? '').trim();
    const email = angleMatch[2]?.trim() ?? from;

    return {
      name: name.length > 0 ? name : (email.split('@')[0] ?? 'Unknown'),
      email: email.toLowerCase(),
    };
  }

  return {
    name: from.split('@')[0] ?? 'Unknown',
    email: from.toLowerCase(),
  };
}

/**
 * Resolve organization slug/id from a Resend receiving address.
 * Supports: `{slug}@*.resend.app`, `resumes+{slug}@...`, `resumes.{slug}@...`
 */
export function extractOrgTokenFromRecipient(address: string): string | null {
  const normalized = address.trim().toLowerCase();
  const atIndex = normalized.indexOf('@');

  if (atIndex === -1) {
    return null;
  }

  const localPart = normalized.slice(0, atIndex);

  const resumesPlus = localPart.match(/^resumes\+(.+)$/);
  if (resumesPlus?.[1] !== undefined) {
    return resumesPlus[1];
  }

  const plusResumes = localPart.match(/^(.+)\+resumes$/);
  if (plusResumes?.[1] !== undefined) {
    return plusResumes[1];
  }

  const resumesDot = localPart.match(/^resumes\.(.+)$/);
  if (resumesDot?.[1] !== undefined) {
    return resumesDot[1];
  }

  if (localPart.length > 0 && localPart !== 'resumes') {
    return localPart;
  }

  return null;
}

async function resolveOrganizationByToken(token: string) {
  const normalizedToken = token.trim().toLowerCase();
  const orConditions: Array<{ slug: string } | { _id: string }> = [
    { slug: normalizedToken },
  ];

  if (mongoose.isValidObjectId(token)) {
    orConditions.push({ _id: token });
  }

  return Organization.findOne({ $or: orConditions });
}

function resolveOrgTokenFromAddresses(addresses: string[]): string | null {
  for (const address of addresses) {
    const token = extractOrgTokenFromRecipient(address);

    if (token !== null) {
      return token;
    }
  }

  return null;
}

async function sleep(ms: number): Promise<void> {
  await new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

function formatFetchError(error: unknown): string {
  if (error instanceof Error) {
    const cause = error.cause;

    if (cause instanceof Error) {
      return `${error.message} (${cause.message})`;
    }

    if (
      cause !== null &&
      typeof cause === 'object' &&
      'code' in cause &&
      typeof cause.code === 'string'
    ) {
      return `${error.message} (${cause.code})`;
    }

    return error.message;
  }

  return String(error);
}

function isRetryableFetchError(error: unknown): boolean {
  if (!(error instanceof Error)) {
    return false;
  }

  if (error.name === 'TimeoutError' || error.name === 'AbortError') {
    return true;
  }

  if (error.message.toLowerCase().includes('fetch failed')) {
    return true;
  }

  const cause = error.cause;

  if (
    cause !== null &&
    typeof cause === 'object' &&
    'code' in cause &&
    typeof cause.code === 'string'
  ) {
    return [
      'EAI_AGAIN',
      'ENOTFOUND',
      'ETIMEDOUT',
      'ECONNRESET',
      'ECONNREFUSED',
      'UND_ERR_CONNECT_TIMEOUT',
    ].includes(cause.code);
  }

  return false;
}

async function fetchBinaryWithRetry(
  url: string,
  label: string,
  attempts = 4,
): Promise<Buffer> {
  const retryDelaysMs = [0, 750, 2000, 4000];
  let lastError: unknown;

  for (let attempt = 0; attempt < attempts; attempt += 1) {
    const delay = retryDelaysMs[attempt] ?? 4000;

    if (delay > 0) {
      await sleep(delay);
      console.warn(
        `[resend-inbound] Retrying download for ${label} (attempt ${attempt + 1}/${attempts})`,
      );
    }

    try {
      const response = await fetch(url, {
        signal: AbortSignal.timeout(30_000),
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }

      return Buffer.from(await response.arrayBuffer());
    } catch (error) {
      lastError = error;

      if (!isRetryableFetchError(error) || attempt === attempts - 1) {
        break;
      }
    }
  }

  throw new ApiError(
    503,
    `Failed to download ${label} from Resend CDN after ${attempts} attempts: ${formatFetchError(lastError)}`,
  );
}

async function downloadPdfAttachment(emailId: string): Promise<{
  fileBuffer: Buffer;
  fileName: string;
}> {
  const resend = getResendClient();

  const { data: attachmentsData, error: attachmentsError } =
    await resend.emails.receiving.attachments.list({ emailId });

  if (attachmentsError !== null && attachmentsError !== undefined) {
    throw new ApiError(
      502,
      `Failed to list attachments: ${attachmentsError.message}`,
    );
  }

  const attachments = attachmentsData?.data ?? [];
  const pdfAttachment = attachments.find(
    (attachment) =>
      attachment.content_type === 'application/pdf' ||
      attachment.filename?.toLowerCase().endsWith('.pdf') === true,
  );

  if (pdfAttachment === undefined) {
    throw new ApiError(400, 'PDF resume attachment is required');
  }

  const fileName = pdfAttachment.filename ?? 'resume.pdf';
  let downloadUrl = pdfAttachment.download_url;

  if (downloadUrl === undefined || downloadUrl.length === 0) {
    const { data: attachmentMeta, error: attachmentError } =
      await resend.emails.receiving.attachments.get({
        emailId,
        id: pdfAttachment.id,
      });

    if (attachmentError !== null && attachmentError !== undefined) {
      throw new ApiError(
        502,
        `Failed to resolve attachment download URL: ${attachmentError.message}`,
      );
    }

    downloadUrl = attachmentMeta?.download_url ?? '';
  }

  if (downloadUrl.length === 0) {
    throw new ApiError(502, 'PDF attachment download URL is unavailable');
  }

  try {
    return {
      fileBuffer: await fetchBinaryWithRetry(downloadUrl, fileName),
      fileName,
    };
  } catch (error) {
    if (!(error instanceof ApiError)) {
      throw error;
    }

    const { data: refreshedAttachment, error: refreshError } =
      await resend.emails.receiving.attachments.get({
        emailId,
        id: pdfAttachment.id,
      });

    if (refreshError !== null && refreshError !== undefined) {
      throw error;
    }

    const refreshedUrl = refreshedAttachment?.download_url;

    if (
      refreshedUrl === undefined ||
      refreshedUrl.length === 0 ||
      refreshedUrl === downloadUrl
    ) {
      throw error;
    }

    console.warn(
      `[resend-inbound] Refreshing attachment URL for ${fileName} after CDN failure`,
    );

    return {
      fileBuffer: await fetchBinaryWithRetry(refreshedUrl, fileName),
      fileName,
    };
  }
}

export async function processResendReceivedEmail(
  emailId: string,
  existingCandidateId?: string,
): Promise<'processed' | 'skipped_duplicate' | 'reprocessed'> {
  if (existingCandidateId === undefined) {
    const duplicate = await Candidate.findOne({ inboundEmailId: emailId }).select(
      '_id status rawResumeText',
    );

    if (duplicate !== null) {
      const isStuckParsing =
        duplicate.status === 'parsing' &&
        (duplicate.rawResumeText === undefined ||
          duplicate.rawResumeText.trim().length === 0);

      if (!isStuckParsing) {
        console.log(
          `[resend-inbound] Skipping duplicate webhook for email ${emailId} (candidate ${duplicate._id.toString()})`,
        );
        return 'skipped_duplicate';
      }

      existingCandidateId = duplicate._id.toString();
      console.log(
        `[resend-inbound] Reprocessing stuck candidate ${existingCandidateId} for email ${emailId}`,
      );
    }
  }

  const resend = getResendClient();

  const { data: email, error: emailError } =
    await resend.emails.receiving.get(emailId);

  if (emailError !== null && emailError !== undefined) {
    throw new ApiError(502, `Failed to fetch received email: ${emailError.message}`);
  }

  if (email === null || email === undefined) {
    throw new ApiError(502, 'Failed to fetch received email');
  }

  const recipientAddresses = [
    ...(email.to ?? []),
    ...(email.received_for ?? []),
  ];

  const orgToken = resolveOrgTokenFromAddresses(recipientAddresses);

  if (orgToken === null) {
    throw new ApiError(
      400,
      'Could not determine organization from recipient address. Use {orgSlug}@your.resend.app or resumes+{orgSlug}@your.resend.app',
    );
  }

  const organization = await resolveOrganizationByToken(orgToken);

  if (organization === null) {
    throw new ApiError(404, 'Organization not found');
  }

  const { fileBuffer, fileName } = await downloadPdfAttachment(emailId);
  const { email: senderEmail, name: senderName } = parseSenderAddress(email.from);
  const subject = email.subject ?? '(no subject)';

  let candidateId: string;
  const isReprocess = existingCandidateId !== undefined;

  if (existingCandidateId !== undefined) {
    const existing = await Candidate.findOne({
      _id: existingCandidateId,
      organizationId: organization._id,
    });

    if (existing === null) {
      throw new ApiError(404, 'Candidate not found for reprocessing');
    }

    existing.status = 'parsing';
    existing.inboundEmailId = emailId;
    await existing.save();
    candidateId = existing._id.toString();
  } else {
    const candidate = await Candidate.create({
      organizationId: organization._id,
      name: senderName,
      email: senderEmail,
      status: 'parsing',
      inboundEmailId: emailId,
    });
    candidateId = candidate._id.toString();
  }

  const mode = await enqueueOrProcessResume({
    organizationId: organization._id.toString(),
    candidateId,
    emailSubject: subject,
    fileBuffer,
    fileName,
  });

  console.log(
    `[resend-inbound] Resume ${mode} for candidate ${candidateId} (org ${organization.slug}, from ${senderEmail})`,
  );

  return isReprocess ? 'reprocessed' : 'processed';
}

export async function reprocessStuckParsingCandidates(): Promise<{
  attempted: number;
  processed: number;
  failed: number;
}> {
  const stuck = await Candidate.find({
    status: 'parsing',
    inboundEmailId: { $exists: true, $nin: [null, ''] },
    $or: [
      { rawResumeText: { $exists: false } },
      { rawResumeText: null },
      { rawResumeText: '' },
    ],
  }).sort({ createdAt: 1 });

  if (stuck.length === 0) {
    return { attempted: 0, processed: 0, failed: 0 };
  }

  let processed = 0;
  let failed = 0;
  const seenEmailIds = new Set<string>();

  for (const candidate of stuck) {
    const emailId = candidate.inboundEmailId;

    if (emailId === undefined || emailId.length === 0) {
      failed += 1;
      continue;
    }

    if (seenEmailIds.has(emailId)) {
      failed += 1;
      continue;
    }

    seenEmailIds.add(emailId);

    try {
      await processResendReceivedEmail(emailId, candidate._id.toString());
      processed += 1;
    } catch (error) {
      failed += 1;
      console.error(
        `[resend-inbound] Failed to reprocess candidate ${candidate._id.toString()}:`,
        error instanceof Error ? error.message : error,
      );
    }
  }

  return {
    attempted: stuck.length,
    processed,
    failed,
  };
}
