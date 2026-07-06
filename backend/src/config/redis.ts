import Redis from 'ioredis';
import { env } from './env';

export const redis = new Redis(env.REDIS_URL, {
  maxRetriesPerRequest: null,
  lazyConnect: true,
  retryStrategy: () => null,
});

let redisReady = false;

export function isRedisReady(): boolean {
  return redisReady;
}

export async function connectRedis(): Promise<boolean> {
  try {
    if (redis.status === 'wait') {
      await redis.connect();
    }

    const pong = await redis.ping();

    if (pong !== 'PONG') {
      throw new Error('Unexpected Redis ping response');
    }

    redisReady = true;
    console.log('Redis connected successfully');
    return true;
  } catch (error) {
    redisReady = false;

    if (redis.status !== 'end') {
      redis.disconnect(false);
    }

    console.warn(
      '[redis] Connection failed — API will start but resume queue is disabled.',
    );
    console.warn(
      '[redis] Start Redis locally, then restart the backend. Windows: run `redis-server` or start the "Redis" service.',
    );
    console.warn(
      '[redis] Docker: publish the port with `-p 6379:6379` (e.g. `docker run -d -p 6379:6379 --name hr-redis redis:latest`).',
    );

    if (error instanceof Error) {
      console.warn(`[redis] Reason: ${error.message}`);
    }

    return false;
  }
}
