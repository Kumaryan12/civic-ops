import { NextResponse } from "next/server";
import type { SystemHealth } from "@/types";
import { isSupabaseServerConfigured } from "@/lib/supabase/server";

function getLlmProvider(): SystemHealth["llmProvider"] {
  const requestedProvider = process.env.LLM_PROVIDER;

  if (requestedProvider === "anthropic" && process.env.ANTHROPIC_API_KEY) {
    return "anthropic";
  }

  if (requestedProvider === "openai" && process.env.OPENAI_API_KEY) {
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

export async function GET() {
  const llmProvider = getLlmProvider();
  const supabaseConfigured = isSupabaseServerConfigured();

  const health: SystemHealth = {
    supabaseConfigured,
    llmConfigured: llmProvider !== "none",
    llmProvider,
    databaseMode: supabaseConfigured ? "supabase-ready" : "local-fallback",
    checkedAt: new Date().toISOString(),
  };

  return NextResponse.json({
    success: true,
    health,
  });
}