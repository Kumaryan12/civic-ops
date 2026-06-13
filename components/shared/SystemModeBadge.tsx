"use client";

function isLlmAvailableInBrowser() {
  return false;
}

interface SystemModeBadgeProps {
  dataMode?: "local" | "supabase";
}

export default function SystemModeBadge({
  dataMode = "local",
}: SystemModeBadgeProps) {
  return (
    <div className="system-mode-badges">
      <span className={`mode-badge ${dataMode}`}>
        {dataMode === "supabase" ? "Supabase DB" : "Local Demo"}
      </span>

      <span className="mode-badge deterministic">Deterministic Agents</span>

      <span className="mode-badge llm">
        {isLlmAvailableInBrowser() ? "LLM Enabled" : "LLM Optional"}
      </span>
    </div>
  );
}