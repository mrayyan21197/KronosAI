import app from './app';
import { connectDB } from './config/db';
import { connectRedis } from './config/redis';
import { env } from './config/env';

async function startServer(): Promise<void> {
  await connectDB();

  const redisConnected = await connectRedis();

  if (redisConnected) {
    const { startResumeWorker } = await import('./workers/resume.worker');
    startResumeWorker();
  }

  const { reprocessStuckParsingCandidates } = await import(
    './services/inbound-email.service'
  );

  void reprocessStuckParsingCandidates()
    .then((result) => {
      if (result.attempted > 0) {
        console.log(
          `[startup] Stuck resume recovery: ${result.processed}/${result.attempted} processed, ${result.failed} failed`,
        );
      }
    })
    .catch((error: unknown) => {
      console.warn(
        '[startup] Stuck resume recovery skipped:',
        error instanceof Error ? error.message : error,
      );
    });

  app.listen(env.PORT, () => {
    console.log(`Server running on port ${env.PORT}`);
  });
}

startServer().catch((error: unknown) => {
  console.error('Failed to start server:', error);
  process.exit(1);
});
