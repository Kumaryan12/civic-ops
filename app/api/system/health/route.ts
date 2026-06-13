import { NextResponse } from "next/server";
import type { SystemHealth } from "@/types";
import { getConfiguredProvider } from "@/lib/llm/provider";
import { isSupabaseServerConfigured } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export async function GET() {
  const llmProvider: SystemHealth["llmProvider"] = getConfiguredProvider();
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
