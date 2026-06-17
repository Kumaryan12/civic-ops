// components/shared/SystemModeBadge.tsx
"use client";

import type { SystemHealth } from "@/types";

interface SystemModeBadgeProps {
  dataMode?: "local" | "supabase";
  isLoading?: boolean;
  systemHealth?: SystemHealth | null;
  systemError?: string | null;
}

const StatusDot = () => (
  <svg 
    width="6" 
    height="6" 
    viewBox="0 0 6 6" 
    fill="currentColor" 
    style={{ marginRight: '6px', opacity: 0.8 }}
    aria-hidden="true"
  >
    <circle cx="3" cy="3" r="3" />
  </svg>
);

export default function SystemModeBadge({
  dataMode = "local",
  isLoading = false,
  systemHealth = null,
  systemError = null,
}: SystemModeBadgeProps) {
  const llmProvider = systemHealth?.llmProvider ?? "none";
  const llmAvailable = Boolean(systemHealth?.llmConfigured);
  const llmLabel =
    isLoading && !systemHealth
      ? "AI checking"
      : llmAvailable
      ? `${llmProvider.toUpperCase()} AI`
      : "AI fallback";

  return (
    <div className="system-mode-badges">
      <span
        className={`mode-badge ${dataMode}`}
        title={
          dataMode === "supabase"
            ? "Using Supabase as the live database."
            : systemError ?? "Using local demo data in this browser."
        }
      >
        <StatusDot />
        {dataMode === "supabase" ? "Live DB" : "Local data"}
      </span>

      <span className={`mode-badge ${llmAvailable ? "llm" : "neutral"}`}>
        <StatusDot />
        {llmLabel}
      </span>
    </div>
  );
}
