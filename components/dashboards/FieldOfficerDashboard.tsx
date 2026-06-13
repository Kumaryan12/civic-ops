import type { Complaint } from "@/types";
import WorkOrderCard from "@/components/WorkOrderCard";
import { getSlaBadge } from "@/lib/utils/dashboardUtils";
import { toneClass } from "@/lib/utils/formatters";

interface FieldOfficerDashboardProps {
  complaints: Complaint[];
  selectedComplaint: Complaint | null;
  onSelectComplaint: (id: string) => void;
  onProgressComplaint: (id: string) => void;
  onEscalateComplaint: (id: string) => void;
  onSubmitClosureProof: (
    id: string,
    closureNote: string,
    closureImageUrl?: string
  ) => void;
}

function isFieldActive(complaint: Complaint) {
  return !["Citizen Verified", "Closed"].includes(complaint.status);
}

function getPriorityWeight(complaint: Complaint) {
  const priorityWeight = {
    Critical: 4,
    High: 3,
    Medium: 2,
    Low: 1,
  };

  return priorityWeight[complaint.priority];
}

function sortOfficerQueue(complaints: Complaint[]) {
  return [...complaints]
    .filter(isFieldActive)
    .sort((a, b) => {
      const priorityDiff = getPriorityWeight(b) - getPriorityWeight(a);

      if (priorityDiff !== 0) {
        return priorityDiff;
      }

      return (
        new Date(a.slaDeadline).getTime() -
        new Date(b.slaDeadline).getTime()
      );
    });
}

export default function FieldOfficerDashboard({
  complaints,
  selectedComplaint,
  onSelectComplaint,
  onProgressComplaint,
  onEscalateComplaint,
  onSubmitClosureProof,
}: FieldOfficerDashboardProps) {
  const officerQueue = sortOfficerQueue(complaints);

  return (
    <section className="grid">
      <div className="dashboard-title">
        <div>
          <span className="system-label">Field Officer Dashboard</span>
          <h2>Assigned work orders and field execution</h2>
        </div>

        <p>
          This dashboard helps field teams see assigned civic work, prioritize
          high-risk issues, follow AI-generated checklists, and update progress.
        </p>
      </div>

      <div className="grid two">
        <div className="card">
          <h2>Assigned work queue</h2>

          <p>
            Complaints are sorted by priority and SLA deadline so officers can
            focus on urgent field action first.
          </p>

          {officerQueue.length === 0 ? (
            <div className="empty-state">
              <strong>No active field work</strong>
              <p>There are no active complaints requiring field action.</p>
            </div>
          ) : (
            <div className="officer-queue">
              {officerQueue.map((complaint) => {
                const sla = getSlaBadge(complaint);
                const isSelected = selectedComplaint?.id === complaint.id;

                return (
                  <button
                    key={complaint.id}
                    type="button"
                    className={`officer-task ${isSelected ? "active" : ""}`}
                    onClick={() => onSelectComplaint(complaint.id)}
                  >
                    <div>
                      <strong>{complaint.issueLabel}</strong>

                      <span>
                        {complaint.id} · {complaint.ward} ·{" "}
                        {complaint.departmentName}
                      </span>

                      <p>{complaint.description}</p>
                    </div>

                    <div className="officer-task-badges">
                      <span className={`badge ${toneClass(complaint.priority)}`}>
                        {complaint.priority}
                      </span>

                      <span className={`badge ${sla.tone}`}>{sla.label}</span>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <div className="card">
          <h2>Selected field task</h2>

          {!selectedComplaint ? (
            <div className="empty-state">
              <strong>No complaint selected</strong>
              <p>
                Select a complaint from the assigned work queue to generate the
                field work order.
              </p>
            </div>
          ) : (
            <>
              <p>
                The Work Order Agent converts the selected complaint into a
                practical action plan for the assigned department.
              </p>

              <WorkOrderCard
  complaint={selectedComplaint}
  onProgress={() => onProgressComplaint(selectedComplaint.id)}
  onEscalate={() => onEscalateComplaint(selectedComplaint.id)}
  onSubmitClosureProof={(closureNote, closureImageUrl) =>
    onSubmitClosureProof(
      selectedComplaint.id,
      closureNote,
      closureImageUrl
    )
  }
/>
            </>
          )}
        </div>
      </div>

      {selectedComplaint && (
        <div className="card">
          <h2>Agent decision trace</h2>

          <p>
            This explains how the system classified, routed, prioritized, and
            prepared this case for field execution.
          </p>

          <div className="trace-list">
            {selectedComplaint.agentTrace.map((step, index) => (
              <div className="trace-step" key={`${step.agent}-${index}`}>
                <div className="trace-dot">{index + 1}</div>

                <div>
                  <strong>{step.agent}</strong>
                  <div className="small">{step.decision}</div>
                  <div className="small">{step.detail}</div>
                  <div className="small">
                    Confidence: {Math.round(step.confidence * 100)}%
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}