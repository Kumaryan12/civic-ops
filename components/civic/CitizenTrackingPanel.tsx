import type { Complaint } from "@/types";
import { getHoursUntilDeadline, getSlaState } from "@/lib/agents";

interface CitizenTrackingPanelProps {
  complaint: Complaint | null;
  onVerify: () => void;
  onReject: () => void;
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(value));
}

function getCitizenSlaMessage(complaint: Complaint) {
  const state = getSlaState(complaint);
  const hours = getHoursUntilDeadline(complaint);

  if (state === "completed") {
    return "This issue has reached a completed or verified stage.";
  }

  if (state === "breached") {
    return `The SLA deadline was breached ${Math.abs(
      hours
    )} hour(s) ago. This issue should be escalated.`;
  }

  if (state === "at_risk") {
    return `This issue is close to SLA breach. ${hours} hour(s) remaining.`;
  }

  return `${hours} hour(s) remaining before the SLA deadline.`;
}

export default function CitizenTrackingPanel({
  complaint,
  onVerify,
  onReject,
}: CitizenTrackingPanelProps) {
  if (!complaint) {
    return (
      <div className="citizen-tracking">
        <span className="system-label">Citizen Tracking</span>
        <h3>No complaint selected</h3>
        <p>
          Submit a complaint or select an existing complaint to view its
          tracking details.
        </p>
      </div>
    );
  }

  const canVerify =
    complaint.status === "Resolved" ||
    complaint.status === "Citizen Verified" ||
    complaint.status === "Closed";

  return (
    <div className="citizen-tracking">
      <div className="tracking-top">
        <div>
          <span className="system-label">Citizen Tracking</span>
          <h3>{complaint.issueLabel}</h3>
        </div>

        <span className={`badge ${complaint.priority.toLowerCase()}`}>
          {complaint.priority}
        </span>
      </div>

      <p>{complaint.description}</p>

      <div className="tracking-grid">
        <div>
          <span>Complaint ID</span>
          <strong>{complaint.id}</strong>
        </div>

        <div>
          <span>Current status</span>
          <strong>{complaint.status}</strong>
        </div>

        <div>
          <span>Department</span>
          <strong>{complaint.departmentName}</strong>
        </div>

        <div>
          <span>Ward</span>
          <strong>{complaint.ward}</strong>
        </div>

        <div>
          <span>SLA deadline</span>
          <strong>{formatDate(complaint.slaDeadline)}</strong>
        </div>

        <div>
          <span>SLA state</span>
          <strong>{getCitizenSlaMessage(complaint)}</strong>
        </div>
      </div>

      <div className="citizen-timeline">
        <h4>Complaint timeline</h4>

        {complaint.statusHistory.map((item, index) => (
          <div className="timeline-item" key={`${item.at}-${index}`}>
            <div className="timeline-dot">{index + 1}</div>

            <div>
              <strong>{item.status}</strong>
              <p>{item.note}</p>
              <span>
                {item.by} · {formatDate(item.at)}
              </span>
            </div>
          </div>
        ))}
      </div>

      <div className="verification-panel">
        <h4>Resolution Verification Agent</h4>

        <p>
          Once the field team marks the issue as resolved, the citizen can
          confirm whether the issue was actually fixed. If not, the system
          reopens and escalates the complaint.
        </p>

        <div className="hero-actions">
          <button className="btn" onClick={onVerify} disabled={!canVerify}>
            Yes, issue is fixed
          </button>

          <button className="btn secondary" onClick={onReject}>
            No, issue still exists
          </button>
        </div>

        {!canVerify && (
          <p className="small">
            Verification normally becomes active after the officer marks the
            complaint as resolved. For demo purposes, “No, issue still exists”
            can still reopen and escalate the case.
          </p>
        )}
      </div>
    </div>
  );
}