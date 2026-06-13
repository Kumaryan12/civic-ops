// components/shared/SystemModeBadge.tsx
"use client";

// Preserving existing logic
function isLlmAvailableInBrowser() {
  return false;
}

interface SystemModeBadgeProps {
  dataMode?: "local" | "supabase";
  isLoading?: boolean; // Included for compatibility with AppFrame props
  systemHealth?: any;  // Included for compatibility with AppFrame props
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
}: SystemModeBadgeProps) {
  const llmAvailable = isLlmAvailableInBrowser();

  return (
    <div className="system-mode-badges">
      <span className={`mode-badge ${dataMode}`}>
        <StatusDot />
        {dataMode === "supabase" ? "Supabase DB" : "Local Mode"}
      </span>

      <span className="mode-badge deterministic">
        <StatusDot />
        Deterministic Agents
      </span>

      <span className={`mode-badge ${llmAvailable ? "llm" : "neutral"}`}>
        <StatusDot />
        {llmAvailable ? "LLM Active" : "LLM Optional"}
      </span>
    </div>
  );
}