import { Queue } from 'bullmq';
import { isRedisReady, redis } from '../config/redis';
import { ApiError } from '../utils/ApiError';
import { processResumePayload } from './resume-processor.service';

export type ResumeQueuePayload = {
  organizationId: string;
  candidateId: string;
  emailSubject: string;
  fileBuffer: Buffer;
  fileName: string;
};

let resumeQueue: Queue<ResumeQueuePayload> | null = null;

function getResumeQueue(): Queue<ResumeQueuePayload> {
  if (!isRedisReady()) {
    throw new ApiError(
      503,
      'Resume queue unavailable — Redis is not connected',
    );
  }

  if (resumeQueue === null) {
    resumeQueue = new Queue<ResumeQueuePayload>('resume-queue', {
      connection: redis as never,
    });
  }

  return resumeQueue;
}

export async function enqueueOrProcessResume(
  payload: ResumeQueuePayload,
): Promise<'queued' | 'processed'> {
  if (!isRedisReady()) {
    console.warn(
      '[resume-queue] Redis unavailable — processing resume inline (dev fallback)',
    );
    await processResumePayload(payload);
    return 'processed';
  }

  const queue = getResumeQueue();
  await queue.add('process-resume', payload);
  return 'queued';
}

export async function addResumeToQueue(
  payload: ResumeQueuePayload,
): Promise<void> {
  await enqueueOrProcessResume(payload);
}
