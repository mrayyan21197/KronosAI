import { Worker } from 'bullmq';
import { redis } from '../config/redis';
import type { ResumeQueuePayload } from '../services/queue.service';
import { processResumePayload } from '../services/resume-processor.service';

export function startResumeWorker(): void {
  const worker = new Worker<ResumeQueuePayload>(
    'resume-queue',
    async (job) => {
      if (job.name !== 'process-resume') {
        return;
      }

      await processResumePayload(job.data);
    },
    {
      connection: redis as never,
    },
  );

  worker.on('failed', (job, error) => {
    console.error(
      `[resume-worker] ✗ Queue job ${job?.id ?? 'unknown'} failed:`,
      error.message,
    );
  });

  worker.on('completed', (job) => {
    console.log(`[resume-worker] Queue job ${job.id} marked completed`);
  });

  console.log('[resume-worker] Started and listening on resume-queue');
}
