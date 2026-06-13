// components/shared/AgentTracePanel.tsx
import React from "react";
import type { Complaint } from "@/types";

interface AgentTracePanelProps {
  complaint: Complaint | null;
  title?: string;
}

export default function AgentTracePanel({
  complaint,
  title = "Agent Execution Trace",
}: AgentTracePanelProps) {
  if (!complaint) {
    return (
      <div className="card" style={{ height: "100%", display: "flex", flexDirection: "column" }}>
        <h2 style={{ marginBottom: "16px" }}>{title}</h2>
        <div style={{ 
          flex: 1, 
          display: "flex", 
          alignItems: "center", 
          justifyContent: "center",
          border: "1px dashed var(--border-focus)",
          borderRadius: "var(--radius-md)"
        }}>
          <p className="text-muted" style={{ fontSize: "13px" }}>Awaiting case selection...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="card">
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "24px" }}>
        <h2 style={{ margin: 0 }}>{title}</h2>
        <span className="badge neutral" style={{ fontFamily: "monospace" }}>
          {complaint.agentTrace.length} Steps
        </span>
      </div>

      <div style={{ position: "relative", display: "flex", flexDirection: "column", gap: "16px" }}>
        {/* Vertical Timeline Connector */}
        <div 
          style={{
            position: "absolute",
            left: "15px",
            top: "8px",
            bottom: "24px",
            width: "2px",
            background: "var(--border)",
            zIndex: 0
          }} 
        />

        {complaint.agentTrace.map((step, index) => {
          const isLlmStep =
            step.agent.toLowerCase().includes("llm") ||
            step.agent.toLowerCase().includes("risk explanation");

          const confidenceScore = Math.round(step.confidence * 100);
          const confColor = confidenceScore >= 85 ? "var(--success)" : confidenceScore >= 60 ? "var(--warning)" : "var(--critical)";

          return (
            <div
              key={`${step.agent}-${index}`}
              style={{
                display: "flex",
                gap: "16px",
                position: "relative",
                zIndex: 1
              }}
            >
              {/* Timeline Dot */}
              <div 
                style={{
                  width: "32px",
                  height: "32px",
                  borderRadius: "50%",
                  background: isLlmStep ? "rgba(139, 92, 246, 0.15)" : "var(--bg-soft)",
                  border: `2px solid ${isLlmStep ? "#8b5cf6" : "var(--border-focus)"}`,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontSize: "12px",
                  fontWeight: "700",
                  color: isLlmStep ? "#c4b5fd" : "var(--text)",
                  flexShrink: 0,
                  marginTop: "2px"
                }}
              >
                {index + 1}
              </div>

              {/* Step Content Card */}
              <div 
                style={{
                  flex: 1,
                  background: isLlmStep ? "rgba(139, 92, 246, 0.04)" : "var(--bg-soft)",
                  border: `1px solid ${isLlmStep ? "rgba(139, 92, 246, 0.3)" : "var(--border)"}`,
                  borderRadius: "var(--radius-md)",
                  padding: "16px",
                  transition: "background 0.15s ease",
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "8px" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                    <strong style={{ fontSize: "14px", letterSpacing: "0.02em" }}>
                      {step.agent.toUpperCase()}
                    </strong>
                    {isLlmStep && (
                      <span 
                        className="badge" 
                        style={{ 
                          background: "rgba(139, 92, 246, 0.15)", 
                          color: "#c4b5fd", 
                          borderColor: "rgba(139, 92, 246, 0.3)" 
                        }}
                      >
                        Generative AI
                      </span>
                    )}
                  </div>
                  
                  <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                    <span className="text-muted" style={{ fontSize: "10px", textTransform: "uppercase", letterSpacing: "0.05em" }}>Conf</span>
                    <span style={{ fontSize: "12px", fontWeight: "600", color: confColor }}>
                      {confidenceScore}%
                    </span>
                  </div>
                </div>

                <div style={{ marginBottom: "6px", fontSize: "13px", fontWeight: "500", color: "var(--text)" }}>
                  {step.decision}
                </div>
                
                <div className="text-muted" style={{ fontSize: "13px", lineHeight: "1.5" }}>
                  {step.detail}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}