import { createOpenRouter } from '@openrouter/ai-sdk-provider';
import {
  APICallError,
  embed,
  generateText,
  NoContentGeneratedError,
} from 'ai';
import { env } from '../config/env';
import { ApiError } from '../utils/ApiError';

export const openrouter = createOpenRouter({
  apiKey: env.OPENROUTER_API_KEY,
});

/**
 * Cheap, fast models with low congestion (verified via OpenRouter API).
 * Avoids popular free-tier models that rate-limit constantly.
 */
const DEFAULT_CHAT_MODELS = [
  'amazon/nova-micro-v1',
  'google/gemini-2.5-flash-lite',
  'qwen/qwen3.5-flash-02-23',
] as const;

const REPROMPT_SYSTEM_NOTE =
  'The previous model failed to produce a valid response. Please carefully complete the user request.';

const REPROMPT_USER_NOTE =
  'Please provide a complete and accurate response to the request above.';

const COMPLETION_TIMEOUT_MS = 120_000;
const RETRY_DELAY_MS = 2_000;

/**
 * OpenRouter embedding models (paid, small cost per resume).
 * @see https://openrouter.ai/models?output_modalities=embeddings
 */
const EMBEDDING_MODELS = [
  'openai/text-embedding-3-small',
  'openai/text-embedding-ada-002',
] as const;

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

export function isVectorMatchEnabled(): boolean {
  const flag = env.OPENROUTER_VECTOR_MATCH?.trim().toLowerCase();

  if (flag === 'true') {
    return true;
  }

  if (flag === 'false') {
    return false;
  }

  return env.NODE_ENV === 'production';
}

function resolveChatModels(): string[] {
  const primary =
    env.OPENROUTER_CHAT_MODEL !== undefined &&
    env.OPENROUTER_CHAT_MODEL.trim().length > 0
      ? env.OPENROUTER_CHAT_MODEL.trim()
      : DEFAULT_CHAT_MODELS[0];

  const models = [primary];

  for (const modelId of DEFAULT_CHAT_MODELS) {
    if (!models.includes(modelId)) {
      models.push(modelId);
    }
  }

  return models;
}

function buildRetrySystem(
  systemPrompt: string,
  attemptIndex: number,
  jsonFormat: boolean,
): string {
  const jsonNote = jsonFormat ? ' Respond with valid JSON only, no markdown fences.' : '';
  const base =
    attemptIndex === 0
      ? systemPrompt
      : `${systemPrompt}\n\n${REPROMPT_SYSTEM_NOTE}${jsonNote}`;

  if (jsonFormat && attemptIndex === 0) {
    return `${base}\n\nYou must respond with valid JSON only, no markdown fences or extra text.`;
  }

  return base;
}

function buildRetryPrompt(
  prompt: string,
  attemptIndex: number,
  jsonFormat: boolean,
): string {
  if (attemptIndex === 0) {
    return prompt;
  }

  const jsonNote = jsonFormat ? ' Return valid JSON only.' : '';
  return `${prompt}\n\n${REPROMPT_USER_NOTE}${jsonNote}`;
}

function stripJsonFences(text: string): string {
  const trimmed = text.trim();
  const fenced = trimmed.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);

  return fenced?.[1]?.trim() ?? trimmed;
}

function validateJsonOutput(text: string): string {
  const candidate = stripJsonFences(text);

  try {
    JSON.parse(candidate);
  } catch {
    throw new Error('Model returned invalid JSON');
  }

  return candidate;
}

function isModelUnavailableError(error: unknown): boolean {
  if (!APICallError.isInstance(error)) {
    return false;
  }

  const message = error.message.toLowerCase();

  return (
    error.statusCode === 404 ||
    message.includes('unavailable') ||
    message.includes('no endpoints found') ||
    message.includes('not found') ||
    message.includes('does not exist')
  );
}

function isRateLimitedError(error: unknown): boolean {
  if (APICallError.isInstance(error) && error.statusCode === 429) {
    return true;
  }

  if (error instanceof Error) {
    return error.message.toLowerCase().includes('rate-limited');
  }

  return false;
}

function isRetryableCompletionError(error: unknown): boolean {
  if (isModelUnavailableError(error) || isRateLimitedError(error)) {
    return true;
  }

  if (APICallError.isInstance(error)) {
    const statusCode = error.statusCode;

    if (statusCode === undefined) {
      return true;
    }

    return (
      statusCode === 429 ||
      statusCode === 500 ||
      statusCode === 502 ||
      statusCode === 503 ||
      statusCode === 408
    );
  }

  if (NoContentGeneratedError.isInstance(error)) {
    return true;
  }

  if (error instanceof Error) {
    const message = error.message.toLowerCase();

    return (
      message.includes('timeout') ||
      message.includes('aborted') ||
      message.includes('invalid json') ||
      message.includes('empty response')
    );
  }

  return false;
}

function isRetryableEmbeddingError(error: unknown): boolean {
  return isRetryableCompletionError(error);
}

export async function callOpenRouterWithFallback(
  prompt: string,
  systemPrompt: string,
  jsonFormat: boolean,
): Promise<string> {
  const chatModels = resolveChatModels();
  let lastError: unknown;

  for (let attemptIndex = 0; attemptIndex < chatModels.length; attemptIndex += 1) {
    const modelId = chatModels[attemptIndex] as string;
    const model = openrouter(modelId);

    try {
      const result = await generateText({
        model,
        system: buildRetrySystem(systemPrompt, attemptIndex, jsonFormat),
        prompt: buildRetryPrompt(prompt, attemptIndex, jsonFormat),
        maxRetries: 0,
        timeout: COMPLETION_TIMEOUT_MS,
      });

      const rawText = result.text.trim();

      if (rawText.length === 0) {
        throw new NoContentGeneratedError({
          message: `Empty response from model "${modelId}"`,
        });
      }

      console.log(`[OpenRouter] Completion succeeded with model "${modelId}"`);
      return jsonFormat ? validateJsonOutput(rawText) : rawText;
    } catch (error) {
      lastError = error;

      if (!isRetryableCompletionError(error)) {
        throw error;
      }

      console.warn(
        `[OpenRouter] Model "${modelId}" failed (${attemptIndex + 1}/${chatModels.length}) — trying next:`,
        error instanceof Error ? error.message : error,
      );

      if (attemptIndex < chatModels.length - 1) {
        await sleep(RETRY_DELAY_MS);
      }
    }
  }

  throw new ApiError(502, 'All OpenRouter chat models failed to respond.');
}

export async function generateEmbedding(text: string): Promise<number[]> {
  let lastError: unknown;

  for (let attemptIndex = 0; attemptIndex < EMBEDDING_MODELS.length; attemptIndex += 1) {
    const modelId = EMBEDDING_MODELS[attemptIndex] as string;

    try {
      const result = await embed({
        model: openrouter.textEmbeddingModel(modelId),
        value: text,
        maxRetries: 0,
      });

      if (result.embedding.length === 0) {
        throw new ApiError(502, 'Embedding service returned an empty response');
      }

      return [...result.embedding];
    } catch (error) {
      lastError = error;

      if (error instanceof ApiError) {
        throw error;
      }

      if (!isRetryableEmbeddingError(error)) {
        throw error;
      }

      console.warn(
        `[OpenRouter] Embedding model "${modelId}" failed (attempt ${attemptIndex + 1}/${EMBEDDING_MODELS.length}):`,
        error instanceof Error ? error.message : error,
      );

      if (attemptIndex < EMBEDDING_MODELS.length - 1) {
        await sleep(RETRY_DELAY_MS);
      }
    }
  }

  if (lastError instanceof Error) {
    console.error('[OpenRouter] All embedding models failed:', lastError.message);
  }

  throw new ApiError(502, 'Embedding service failed to generate a vector');
}
