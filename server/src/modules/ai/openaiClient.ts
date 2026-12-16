import { AppError } from '../../utils/AppError.js';
import type { EnvConfig } from '../../validators/env.validator.js';

const DEFAULT_AI_BASE_URL = 'https://generativelanguage.googleapis.com/v1beta/openai';
const AI_TIMEOUT_MS = 20000;
const RETRYABLE_STATUSES = new Set([429, 503]);

export function getResolvedAiConfig(env?: Partial<EnvConfig>) {
  const apiKey = (env?.AI_API_KEY || env?.OPENAI_API_KEY || '').trim();
  const baseUrl = (env?.AI_BASE_URL || DEFAULT_AI_BASE_URL).trim().replace(/\/+$/, '');
  const model = (
    (env?.AI_API_KEY ? env?.AI_MODEL : env?.OPENAI_MODEL || env?.AI_MODEL) || 'gemini-3.5-flash-lite'
  ).trim();
  return { apiKey, baseUrl, model };
}

export function isAiConfigured(env?: Partial<EnvConfig>): boolean {
  return getResolvedAiConfig(env).apiKey.length > 0;
}

function extractUpstreamErrorMessage(data: any, status: number): string {
  if (Array.isArray(data)) {
    return data[0]?.error?.message || `AI API request failed with status ${status}`;
  }
  return data?.error?.message || `AI API request failed with status ${status}`;
}

/**
 * Creates an OpenAI-compatible Chat Completions JSON adapter (supports Google Gemini & OpenAI)
 * with timeout, transient 429/503 retry, and injectable fetch for testing.
 * @param {typeof fetch} [fetchImpl=globalThis.fetch]
 */
export interface CompleteJsonParams {
  apiKey: string;
  baseUrl?: string;
  model: string;
  systemPrompt: string;
  userPrompt: string;
  maxTokens?: number;
}

export function createOpenAiClient(fetchImpl: typeof fetch = globalThis.fetch) {
  return {
    async completeJson({
      apiKey,
      baseUrl = DEFAULT_AI_BASE_URL,
      model,
      systemPrompt,
      userPrompt,
      maxTokens = 700
    }: CompleteJsonParams) {
      const endpoint = `${baseUrl.replace(/\/+$/, '')}/chat/completions`;
      const maxAttempts = 2;

      for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), AI_TIMEOUT_MS);

        try {
          const response = await fetchImpl(endpoint, {
            method: 'POST',
            signal: controller.signal,
            headers: {
              Authorization: `Bearer ${apiKey}`,
              'Content-Type': 'application/json'
            },
            body: JSON.stringify({
              model,
              temperature: 0.4,
              max_tokens: maxTokens,
              response_format: { type: 'json_object' },
              messages: [
                { role: 'system', content: systemPrompt },
                { role: 'user', content: userPrompt }
              ]
            })
          });

          const data = await response.json().catch(() => ({}));
          if (!response.ok) {
            if (RETRYABLE_STATUSES.has(response.status) && attempt < maxAttempts) {
              await new Promise((resolve) => setTimeout(resolve, 1200));
              continue;
            }
            throw new AppError(
              extractUpstreamErrorMessage(data, response.status),
              response.status === 503 ? 503 : 502,
              'AI_PROVIDER_ERROR'
            );
          }

          const rawContent = data?.choices?.[0]?.message?.content;
          if (typeof rawContent !== 'string' || !rawContent.trim()) {
            throw new AppError('AI provider returned an empty response.', 502, 'AI_INVALID_OUTPUT');
          }

          return {
            rawContent,
            model: data.model || model,
            tokenUsage: {
              promptTokens: Number(data?.usage?.prompt_tokens) || 0,
              completionTokens: Number(data?.usage?.completion_tokens) || 0,
              totalTokens: Number(data?.usage?.total_tokens) || 0
            }
          };
        } catch (err: any) {
          if (err?.name === 'AbortError') {
            throw new AppError('AI request timed out. Please try again.', 504, 'AI_TIMEOUT');
          }
          if (err instanceof AppError) {
            throw err;
          }
          throw new AppError('Failed to reach AI provider.', 502, 'AI_PROVIDER_ERROR');
        } finally {
          clearTimeout(timer);
        }
      }
      throw new AppError('Failed to reach AI provider.', 502, 'AI_PROVIDER_ERROR');
    }
  };
}
