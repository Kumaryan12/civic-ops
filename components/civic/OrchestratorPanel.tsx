import type { Complaint } from "@/types";

interface OrchestratorPanelProps {
  complaint?: Complaint | null;
}

const BASE_STAGES = [
  {
    key: "intake",
    label: "Intake",
    agent: "Citizen Intake Gateway",
    description: "Receives natural-language civic complaint from citizen.",
  },
  {
    key: "understanding",
    label: "Understanding",
    agent: "Complaint Understanding Agent",
    description: "Extracts issue type, keywords, and urgency signals.",
  },
  {
    key: "location",
    label: "Location",
    agent: "Location Intelligence Agent",
    description: "Maps vague location text to ward and municipality.",
  },
  {
    key: "routing",
    label: "Routing",
    agent: "Department Routing Agent",
    description: "Assigns the complaint to the responsible civic department.",
  },
  {
    key: "severity",
    label: "Severity",
    agent: "Priority & Severity Agent",
    description: "Calculates public risk, urgency, and priority score.",
  },
  {
    key: "duplicate",
    label: "Duplicate Check",
    agent: "Duplicate Detection Agent",
    description: "Finds similar complaints and merges them into civic clusters.",
  },
  {
    key: "sla",
    label: "SLA",
    agent: "SLA Management Agent",
    description: "Assigns resolution deadline based on issue type and severity.",
  },
  {
    key: "escalation",
    label: "Escalation Monitor",
    agent: "Escalation Agent",
    description: "Monitors breach risk and escalates unresolved issues.",
  },
];

function findAgentDecision(complaint: Complaint | null | undefined, agent: string) {
  if (!complaint) return null;

  return complaint.agentTrace.find((trace) =>
    trace.agent.toLowerCase().includes(agent.toLowerCase().split(" ")[0])
  );
}

export default function OrchestratorPanel({ complaint }: OrchestratorPanelProps) {
  return (
    <div className="orchestrator-panel">
      <div className="orchestrator-header">
        <div>
          <span className="system-label">Master Orchestrator</span>
          <h2>Agentic workflow execution</h2>
        </div>

        <div className="orchestrator-state">
          {complaint ? "Workflow Completed" : "Ready"}
        </div>
      </div>

      <div className="orchestrator-chain">
        {BASE_STAGES.map((stage, index) => {
          const decision = findAgentDecision(complaint, stage.agent);
          const isCompleted = Boolean(complaint);
          const isHighlighted =
            complaint &&
            (stage.key === "escalation"
              ? complaint.escalationLevel > 0
              : decision || index <= 6);

          return (
            <div
              className={`orchestrator-stage ${
                isCompleted ? "completed" : ""
              } ${isHighlighted ? "highlighted" : ""}`}
              key={stage.key}
            >
              <div className="stage-index">{index + 1}</div>

              <div className="stage-body">
                <div className="stage-label">{stage.label}</div>
                <strong>{stage.agent}</strong>

                <p>{decision?.decision ?? stage.description}</p>

                {decision && (
                  <div className="stage-confidence">
                    Confidence: {Math.round(decision.confidence * 100)}%
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {complaint && (
        <div className="orchestrator-summary">
          <div>
            <span>Final department</span>
            <strong>{complaint.departmentName}</strong>
          </div>

          <div>
            <span>Priority</span>
            <strong>{complaint.priority}</strong>
          </div>

          <div>
            <span>Severity score</span>
            <strong>{complaint.severityScore}/100</strong>
          </div>

          <div>
            <span>Civic cluster</span>
            <strong>{complaint.clusterId}</strong>
          </div>
        </div>
      )}
    </div>
  );
}