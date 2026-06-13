import OpenAI from "openai";
import Anthropic from "@anthropic-ai/sdk";
import { z } from "zod";

export type LlmProvider = "openai" | "anthropic" | "groq" | "none";

const GROQ_BASE_URL = "https://api.groq.com/openai/v1";

export const LlmStructuredResponseSchema = z.object({
  issueType: z.string(),
  issueLabel: z.string(),
  summary: z.string(),
  urgencySignals: z.array(z.string()),
  riskFactors: z.array(z.string()),
  reasoning: z.string(),
  confidence: z.number().min(0).max(1),
});

export type LlmStructuredResponse = z.infer<typeof LlmStructuredResponseSchema>;

function isUsableEnvValue(value: string | undefined) {
  if (!value) return false;

  const normalized = value.trim();

  return (
    normalized.length > 0 &&
    !normalized.startsWith("your_") &&
    !normalized.includes("your_")
  );
}

export function getConfiguredProvider(): LlmProvider {
  const requested = process.env.LLM_PROVIDER;

  if (requested === "groq" && isUsableEnvValue(process.env.GROQ_API_KEY)) {
    return "groq";
  }

  if (requested === "anthropic" && isUsableEnvValue(process.env.ANTHROPIC_API_KEY)) {
    return "anthropic";
  }

  if (requested === "openai" && isUsableEnvValue(process.env.OPENAI_API_KEY)) {
    return "openai";
  }

  if (isUsableEnvValue(process.env.OPENAI_API_KEY)) {
    return "openai";
  }

  if (isUsableEnvValue(process.env.GROQ_API_KEY)) {
    return "groq";
  }

  if (isUsableEnvValue(process.env.ANTHROPIC_API_KEY)) {
    return "anthropic";
  }

  return "none";
}

function extractJson(text: string) {
  const trimmed = text.trim();

  if (trimmed.startsWith("{") && trimmed.endsWith("}")) {
    return trimmed;
  }

  const match = trimmed.match(/\{[\s\S]*\}/);

  return match?.[0] ?? "";
}

export function isLlmConfigured() {
  return getConfiguredProvider() !== "none";
}

export async function callJsonLlm<T>(
  prompt: string,
  schema: z.ZodType<T>,
  options: {
    system?: string;
    maxTokens?: number;
    temperature?: number;
  } = {}
) {
  const provider = getConfiguredProvider();

  if (provider === "none") {
    return null;
  }

  try {
    if (provider === "openai" || provider === "groq") {
      const client = new OpenAI({
        apiKey:
          provider === "groq"
            ? process.env.GROQ_API_KEY
            : process.env.OPENAI_API_KEY,
        baseURL: provider === "groq" ? GROQ_BASE_URL : undefined,
      });

      const response = await client.chat.completions.create({
        model:
          provider === "groq"
            ? process.env.GROQ_MODEL ?? "llama-3.3-70b-versatile"
            : process.env.OPENAI_MODEL ?? "gpt-4o-mini",
        temperature: options.temperature ?? 0.2,
        max_tokens: options.maxTokens,
        messages: [
          {
            role: "system",
            content:
              options.system ??
              "You are a civic operations AI agent. Return only valid JSON. Do not include markdown.",
          },
          {
            role: "user",
            content: prompt,
          },
        ],
      });

      const text = response.choices[0]?.message?.content ?? "";
      const jsonText = extractJson(text);

      if (!jsonText) return null;

      const parsed = JSON.parse(jsonText) as unknown;

      return schema.parse(parsed);
    }

    if (provider === "anthropic") {
      const client = new Anthropic({
        apiKey: process.env.ANTHROPIC_API_KEY,
      });

      const response = await client.messages.create({
        model: process.env.ANTHROPIC_MODEL ?? "claude-3-5-sonnet-latest",
        max_tokens: options.maxTokens ?? 900,
        temperature: options.temperature ?? 0.2,
        system:
          options.system ??
          "You are a civic operations AI agent. Return only valid JSON. Do not include markdown.",
        messages: [
          {
            role: "user",
            content: prompt,
          },
        ],
      });

      const firstBlock = response.content[0];

      if (!firstBlock || firstBlock.type !== "text") {
        return null;
      }

      const jsonText = extractJson(firstBlock.text);

      if (!jsonText) return null;

      const parsed = JSON.parse(jsonText) as unknown;

      return schema.parse(parsed);
    }

    return null;
  } catch (error) {
    console.error("[LLM Provider] Falling back to deterministic agents", error);
    return null;
  }
}

export async function callStructuredLlm(prompt: string) {
  return callJsonLlm(prompt, LlmStructuredResponseSchema);
}
