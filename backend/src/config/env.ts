import { config } from 'dotenv';
import { z } from 'zod';

config();

const requiredString = (name: string) =>
  z
    .string({
      error: `${name} is required`,
    })
    .min(1, { error: `${name} is required` });

const envSchema = z.object({
  PORT: z.coerce
    .number({
      error: 'PORT is required',
    })
    .int({ error: 'PORT must be an integer' })
    .positive({ error: 'PORT must be a positive number' }),
  MONGODB_URI: requiredString('MONGODB_URI'),
  JWT_SECRET: requiredString('JWT_SECRET'),
  REDIS_URL: requiredString('REDIS_URL'),
  OPENROUTER_API_KEY: requiredString('OPENROUTER_API_KEY'),
  NODE_ENV: z.enum(['development', 'production', 'test'], {
    error: 'NODE_ENV is required and must be development, production, or test',
  }),
  ORIGIN: z.url({ error: 'ORIGIN is required and must be a valid URL' }),
  RESEND_API_KEY: z.string().optional(),
  EMAIL_FROM: z.string().optional(),
  /** Resend sandbox: deliver all outbound mail here when EMAIL_FROM uses @resend.dev */
  EMAIL_SANDBOX_RECIPIENT: z.string().optional(),
  RESEND_WEBHOOK_SECRET: z.string().optional(),
  CAL_COM_API_KEY: z.string().optional(),
  CAL_COM_EVENT_TYPE_ID: z.string().optional(),
  /** Optional primary chat model. Defaults to amazon/nova-micro-v1 when unset. */
  OPENROUTER_CHAT_MODEL: z.string().optional(),
  /** Set to "true" to enable embedding/vector job matching. Default: off in development. */
  OPENROUTER_VECTOR_MATCH: z.string().optional(),
});

function parseEnv() {
  const result = envSchema.safeParse(process.env);

  if (!result.success) {
    const missingOrInvalid = [
      ...new Set(
        result.error.issues.map((issue) => {
          const key = issue.path[0];
          return typeof key === 'string' ? key : issue.message;
        }),
      ),
    ];

    throw new Error(
      `Missing or invalid environment variable(s): ${missingOrInvalid.join(', ')}`,
    );
  }

  return result.data;
}

export const env = parseEnv();

export type Env = z.infer<typeof envSchema>;
