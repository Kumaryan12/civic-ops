import OpenAI from "openai";
import Anthropic from "@anthropic-ai/sdk";
import { z } from "zod";

export type LlmProvider = "openai" | "anthropic" | "none";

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

function getConfiguredProvider(): LlmProvider {
  const requested = process.env.LLM_PROVIDER;

  if (requested === "anthropic" && process.env.ANTHROPIC_API_KEY) {
    return "anthropic";
  }

  if (requested === "openai" && process.env.OPENAI_API_KEY) {
    return "openai";
  }

  if (process.env.OPENAI_API_KEY) {
    return "openai";
  }

  if (process.env.ANTHROPIC_API_KEY) {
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

export async function callStructuredLlm(prompt: string) {
  const provider = getConfiguredProvider();

  if (provider === "none") {
    return null;
  }

  try {
    if (provider === "openai") {
      const client = new OpenAI({
        apiKey: process.env.OPENAI_API_KEY,
      });

      const response = await client.chat.completions.create({
        model: "gpt-4o-mini",
        temperature: 0.2,
        messages: [
          {
            role: "system",
            content:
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

      return LlmStructuredResponseSchema.parse(parsed);
    }

    if (provider === "anthropic") {
      const client = new Anthropic({
        apiKey: process.env.ANTHROPIC_API_KEY,
      });

      const response = await client.messages.create({
        model: "claude-3-5-sonnet-latest",
        max_tokens: 900,
        temperature: 0.2,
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

      return LlmStructuredResponseSchema.parse(parsed);
    }

    return null;
  } catch (error) {
    console.error("[LLM Provider] Falling back to deterministic agents", error);
    return null;
  }
}