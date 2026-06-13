import type { Complaint, TransparencyReport } from "@/types";
import { getHoursUntilDeadline, getSlaState } from "@/lib/agents";

interface SupervisorDashboardProps {
  complaints: Complaint[];
  report: TransparencyReport;
  selectedComplaint: Complaint | null;
  onSelectComplaint: (id: string) => void;
  onEscalate: (id: string) => void;
  onProgress: (id: string) => void;
}

function isClosed(complaint: Complaint) {
  return ["Resolved", "Citizen Verified", "Closed"].includes(complaint.status);
}

function getRiskReason(complaint: Complaint) {
  const state = getSlaState(complaint);
  const hours = getHoursUntilDeadline(complaint);

  if (state === "breached") {
    return `SLA breached ${Math.abs(hours)} hour(s) ago`;
  }

  if (state === "at_risk") {
    return `SLA breach risk: ${hours} hour(s) left`;
  }

  if (complaint.priority === "Critical") {
    return "Critical public safety issue";
  }

  if (complaint.duplicateCount >= 5) {
    return `${complaint.duplicateCount} similar citizen reports`;
  }

  return "Supervisor review required";
}

function getSupervisorQueue(complaints: Complaint[]) {
  return complaints
    .filter((complaint) => {
      const slaState = getSlaState(complaint);

      return (
        !isClosed(complaint) &&
        (complaint.escalationLevel > 0 ||
          complaint.priority === "Critical" ||
          slaState === "breached" ||
          slaState === "at_risk" ||
          complaint.duplicateCount >= 5)
      );
    })
    .sort((a, b) => {
      const aScore =
        a.escalationLevel * 30 +
        (a.priority === "Critical" ? 40 : 0) +
        (getSlaState(a) === "breached" ? 50 : 0) +
        a.duplicateCount;

      const bScore =
        b.escalationLevel * 30 +
        (b.priority === "Critical" ? 40 : 0) +
        (getSlaState(b) === "breached" ? 50 : 0) +
        b.duplicateCount;

      return bScore - aScore;
    });
}

export default function SupervisorDashboard({
  complaints,
  report,
  selectedComplaint,
  onSelectComplaint,
  onEscalate,
  onProgress,
}: SupervisorDashboardProps) {
  const supervisorQueue = getSupervisorQueue(complaints);

  const breachedCount = complaints.filter(
    (complaint) => !isClosed(complaint) && getSlaState(complaint) === "breached"
  ).length;

  const escalatedCount = complaints.filter(
    (complaint) => !isClosed(complaint) && complaint.escalationLevel > 0
  ).length;

  const criticalCount = complaints.filter(
    (complaint) => !isClosed(complaint) && complaint.priority === "Critical"
  ).length;

  const worstDepartment = [...report.departmentReports].sort(
    (a, b) => a.efficiencyScore - b.efficiencyScore
  )[0];

  return (
    <section className="grid">
      <div className="dashboard-title">
        <div>
          <span className="system-label">Supervisor Escalation Dashboard</span>
          <h2>Escalation, SLA breach, and high-risk complaint control</h2>
        </div>

        <p>
          This dashboard is for supervisors who handle unresolved, delayed, or
          high-risk civic incidents that need intervention beyond normal field
          workflow.
        </p>
      </div>

      <div className="grid three">
        <div className="metric">
          <span>Escalated cases</span>
          <strong>{escalatedCount}</strong>
        </div>

        <div className="metric">
          <span>SLA breached</span>
          <strong>{breachedCount}</strong>
        </div>

        <div className="metric">
          <span>Critical open</span>
          <strong>{criticalCount}</strong>
        </div>
      </div>

      <div className="grid two">
        <div className="card">
          <h2>Supervisor priority queue</h2>

          <p>
            The Escalation Agent pushes urgent cases here when SLA risk,
            repeated complaints, critical priority, or unresolved status is
            detected.
          </p>

          {supervisorQueue.length === 0 ? (
            <p className="small">No supervisor-level issue at the moment.</p>
          ) : (
            <div className="supervisor-list">
              {supervisorQueue.map((complaint) => (
                <button
                  key={complaint.id}
                  type="button"
                  className="supervisor-item"
                  onClick={() => onSelectComplaint(complaint.id)}
                >
                  <div>
                    <strong>{complaint.issueLabel}</strong>

                    <span>
                      {complaint.ward} · {complaint.departmentName}
                    </span>

                    <p>{getRiskReason(complaint)}</p>
                  </div>

                  <div className="supervisor-badges">
                    <span className={`badge ${complaint.priority.toLowerCase()}`}>
                      {complaint.priority}
                    </span>

                    {complaint.escalationLevel > 0 && (
                      <span className="badge warning">
                        L{complaint.escalationLevel} escalation
                      </span>
                    )}

                    {getSlaState(complaint) === "breached" && (
                      <span className="badge critical">SLA breached</span>
                    )}
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="card">
          <h2>Supervisor action panel</h2>

          {!selectedComplaint ? (
            <p className="small">Select a complaint from the queue.</p>
          ) : (
            <div className="supervisor-action">
              <span className="system-label">Selected Case</span>

              <h3>{selectedComplaint.issueLabel}</h3>

              <p>{selectedComplaint.description}</p>

              <div className="tracking-grid">
                <div>
                  <span>Complaint ID</span>
                  <strong>{selectedComplaint.id}</strong>
                </div>

                <div>
                  <span>Status</span>
                  <strong>{selectedComplaint.status}</strong>
                </div>

                <div>
                  <span>Department</span>
                  <strong>{selectedComplaint.departmentName}</strong>
                </div>

                <div>
                  <span>Ward</span>
                  <strong>{selectedComplaint.ward}</strong>
                </div>

                <div>
                  <span>Severity</span>
                  <strong>{selectedComplaint.severityScore}/100</strong>
                </div>

                <div>
                  <span>Similar reports</span>
                  <strong>{selectedComplaint.duplicateCount}</strong>
                </div>
              </div>

              <div className="supervisor-reason">
                <strong>Escalation Agent Reason</strong>
                <p>{getRiskReason(selectedComplaint)}</p>
              </div>

              <div className="hero-actions">
                <button
                  className="btn"
                  onClick={() => onProgress(selectedComplaint.id)}
                >
                  Approve next action
                </button>

                <button
                  className="btn secondary"
                  onClick={() => onEscalate(selectedComplaint.id)}
                >
                  Escalate to next level
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="card">
        <h2>Department delay intelligence</h2>

        <p>
          The supervisor can identify which department needs operational review
          based on backlog, pending cases, SLA breaches, and efficiency score.
        </p>

        <div className="department-delay-grid">
          {report.departmentReports.map((department) => (
            <div className="department-delay-card" key={department.department}>
              <span>{department.department}</span>

              <strong>{department.efficiencyScore}/100</strong>

              <p>
                {department.total} total · {department.pending} pending ·{" "}
                {department.slaBreached} SLA breached
              </p>
            </div>
          ))}
        </div>

        {worstDepartment && (
          <div className="supervisor-reason section-spacer">
            <strong>AI Recommendation</strong>
            <p>
              {worstDepartment.department} currently has the lowest efficiency
              score. Supervisor review is recommended for pending assignments,
              manpower allocation, and SLA breach prevention.
            </p>
          </div>
        )}
      </div>
    </section>
  );
}