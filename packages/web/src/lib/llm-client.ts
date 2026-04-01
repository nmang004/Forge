/**
 * Gemini 3.1 Flash Lite client wrapper. All LLM features go through this module.
 * Handles retry, timeout, cost tracking, and error normalization.
 */

import { GoogleGenAI } from "@google/genai";

const MODEL = "gemini-3.1-flash-lite-preview";
const MAX_RETRIES = 3;
const RETRY_DELAYS = [2000, 4000, 8000];
const REQUEST_TIMEOUT_MS = 15000;

let ai: GoogleGenAI | null = null;

function getClient(): GoogleGenAI {
  if (!ai) {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) throw new Error("GEMINI_API_KEY is not configured");
    ai = new GoogleGenAI({ apiKey });
  }
  return ai;
}

export interface LLMUsageStats {
  totalRequests: number;
  successfulRequests: number;
  failedRequests: number;
  totalInputTokens: number;
  totalOutputTokens: number;
  estimatedCostUsd: number;
}

let usageStats: LLMUsageStats = {
  totalRequests: 0,
  successfulRequests: 0,
  failedRequests: 0,
  totalInputTokens: 0,
  totalOutputTokens: 0,
  estimatedCostUsd: 0,
};

export function getUsageStats(): LLMUsageStats {
  return { ...usageStats };
}

export function resetUsageStats(): void {
  usageStats = { totalRequests: 0, successfulRequests: 0, failedRequests: 0, totalInputTokens: 0, totalOutputTokens: 0, estimatedCostUsd: 0 };
}

/**
 * Make a request to Gemini with structured JSON output, retry logic, and cost tracking.
 */
export async function geminiRequest<T>(
  systemInstruction: string,
  userContent: string,
  responseSchema: Record<string, unknown>,
  thinkingLevel: "minimal" | "low" | "medium" | "high" = "minimal"
): Promise<T | null> {
  const client = getClient();
  let lastError: Error | null = null;

  for (let attempt = 0; attempt <= MAX_RETRIES; attempt++) {
    if (attempt > 0) {
      await new Promise((r) => setTimeout(r, RETRY_DELAYS[attempt - 1]));
    }

    usageStats.totalRequests++;

    try {
      const result = await Promise.race([
        client.models.generateContent({
          model: MODEL,
          contents: userContent,
          config: {
            systemInstruction,
            responseMimeType: "application/json",
            responseSchema,
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            thinkingConfig: { thinkingLevel } as any,
          },
        }),
        new Promise<never>((_, reject) =>
          setTimeout(() => reject(new Error("LLM request timeout")), REQUEST_TIMEOUT_MS)
        ),
      ]);

      const response = result as { text?: string; usageMetadata?: { promptTokenCount?: number; candidatesTokenCount?: number } };

      if (response.usageMetadata) {
        const inputTokens = response.usageMetadata.promptTokenCount || 0;
        const outputTokens = response.usageMetadata.candidatesTokenCount || 0;
        usageStats.totalInputTokens += inputTokens;
        usageStats.totalOutputTokens += outputTokens;
        usageStats.estimatedCostUsd +=
          (inputTokens / 1_000_000) * 0.25 + (outputTokens / 1_000_000) * 1.50;
      }

      const text = response.text;
      if (!text) throw new Error("Empty response from Gemini");

      const parsed = JSON.parse(text) as T;
      usageStats.successfulRequests++;
      return parsed;
    } catch (error) {
      lastError = error instanceof Error ? error : new Error(String(error));
      if (isNonRetryable(lastError)) {
        usageStats.failedRequests++;
        console.error(`[LLM] Non-retryable error: ${lastError.message}`);
        return null;
      }
      console.warn(`[LLM] Attempt ${attempt + 1}/${MAX_RETRIES + 1} failed: ${lastError.message}`);
    }
  }

  usageStats.failedRequests++;
  console.error(`[LLM] All attempts failed. Last error: ${lastError?.message}`);
  return null;
}

function isNonRetryable(error: Error): boolean {
  const msg = error.message.toLowerCase();
  return msg.includes("api key") || msg.includes("permission") || msg.includes("quota") || msg.includes("safety");
}
