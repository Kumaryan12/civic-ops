import type { Complaint } from "@/types";

interface AgentTracePanelProps {
  complaint: Complaint | null;
  title?: string;
}

export default function AgentTracePanel({
  complaint,
  title = "Agent decision trace",
}: AgentTracePanelProps) {
  if (!complaint) {
    return (
      <div className="agent-trace-panel">
        <h2>{title}</h2>
        <p className="small">No complaint selected.</p>
      </div>
    );
  }

  return (
    <div className="agent-trace-panel">
      <h2>{title}</h2>

      <p>
        This shows every agent decision made while processing the complaint,
        including deterministic agents and optional LLM reasoning.
      </p>

      <div className="trace-list">
        {complaint.agentTrace.map((step, index) => {
          const isLlmStep =
            step.agent.toLowerCase().includes("llm") ||
            step.agent.toLowerCase().includes("risk explanation");

          return (
            <div
              className={`trace-step ${isLlmStep ? "llm-trace-step" : ""}`}
              key={`${step.agent}-${index}`}
            >
              <div className="trace-dot">{index + 1}</div>

              <div>
                <strong>{step.agent}</strong>

                {isLlmStep && (
                  <span className="badge llm-visible-badge">
                    LLM Layer
                  </span>
                )}

                <div className="small">{step.decision}</div>
                <div className="small">{step.detail}</div>
                <div className="small">
                  Confidence: {Math.round(step.confidence * 100)}%
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}