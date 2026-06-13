import type { Complaint, TransparencyReport } from "@/types";
import { getHoursUntilDeadline, getSlaState } from "@/lib/agents";

interface OperationsIntelligenceProps {
  complaints: Complaint[];
  report: TransparencyReport;
  onSelectComplaint: (id: string) => void;
}

function isOpenComplaint(complaint: Complaint) {
  return !["Resolved", "Citizen Verified", "Closed"].includes(complaint.status);
}

function getRiskLabel(complaint: Complaint) {
  const state = getSlaState(complaint);
  const hours = getHoursUntilDeadline(complaint);

  if (state === "breached") {
    return `SLA breached ${Math.abs(hours)}h ago`;
  }

  if (state === "at_risk") {
    return `SLA risk: ${hours}h left`;
  }

  return `${hours}h left`;
}

function scoreTone(score: number) {
  if (score >= 80) return "success";
  if (score >= 55) return "warning";
  return "critical";
}

export default function OperationsIntelligence({
  complaints,
  report,
  onSelectComplaint,
}: OperationsIntelligenceProps) {
  const slaRiskComplaints = complaints
    .filter((complaint) => {
      const state = getSlaState(complaint);
      return isOpenComplaint(complaint) && (state === "at_risk" || state === "breached");
    })
    .sort((a, b) => {
      return (
        new Date(a.slaDeadline).getTime() - new Date(b.slaDeadline).getTime()
      );
    })
    .slice(0, 4);

  const criticalOpenComplaints = complaints
    .filter(
      (complaint) =>
        complaint.priority === "Critical" && isOpenComplaint(complaint)
    )
    .slice(0, 4);

  const worstDepartment = [...report.departmentReports].sort(
    (a, b) => a.efficiencyScore - b.efficiencyScore
  )[0];

  const topWard = report.wardReports[0];
  const topIssue = report.topIssues[0];

  return (
    <div className="ops-intelligence">
      <div className="ops-header">
        <div>
          <span className="system-label">Operations Intelligence</span>
          <h2>AI civic command insights</h2>
        </div>

        <p>
          The system continuously watches SLA risk, hotspot wards, department
          load, and escalation triggers.
        </p>
      </div>

      <div className="ops-grid">
        <div className="ops-card">
          <span className="ops-label">Highest civic issue</span>
          <strong>{topIssue?.label ?? "No issue data"}</strong>
          <p>
            {topIssue
              ? `${topIssue.count} complaint(s) detected in this category.`
              : "No complaint category has been detected yet."}
          </p>
        </div>

        <div className="ops-card">
          <span className="ops-label">Current hotspot</span>
          <strong>{topWard?.ward ?? "No ward data"}</strong>
          <p>
            {topWard
              ? `${topWard.total} total issue(s), ${topWard.pending} pending, ${topWard.critical} critical.`
              : "No ward hotspot detected yet."}
          </p>
        </div>

        <div className="ops-card">
          <span className="ops-label">Lowest efficiency department</span>
          <strong>{worstDepartment?.department ?? "No department data"}</strong>
          <p>
            {worstDepartment
              ? `${worstDepartment.efficiencyScore}/100 efficiency score with ${worstDepartment.pending} pending issue(s).`
              : "No department performance data available."}
          </p>
        </div>
      </div>

      <div className="ops-grid two-cols">
        <div className="ops-panel">
          <h3>SLA risk queue</h3>

          {slaRiskComplaints.length === 0 ? (
            <p className="muted-text">No active SLA risks at the moment.</p>
          ) : (
            <div className="risk-list">
              {slaRiskComplaints.map((complaint) => (
                <button
                  className="risk-item"
                  key={complaint.id}
                  onClick={() => onSelectComplaint(complaint.id)}
                  type="button"
                >
                  <div>
                    <strong>{complaint.issueLabel}</strong>
                    <span>{complaint.ward} · {complaint.departmentName}</span>
                  </div>

                  <span className="badge critical">{getRiskLabel(complaint)}</span>
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="ops-panel">
          <h3>Critical open issues</h3>

          {criticalOpenComplaints.length === 0 ? (
            <p className="muted-text">No unresolved critical issue right now.</p>
          ) : (
            <div className="risk-list">
              {criticalOpenComplaints.map((complaint) => (
                <button
                  className="risk-item"
                  key={complaint.id}
                  onClick={() => onSelectComplaint(complaint.id)}
                  type="button"
                >
                  <div>
                    <strong>{complaint.issueLabel}</strong>
                    <span>{complaint.locationText} · {complaint.status}</span>
                  </div>

                  <span className="badge critical">
                    {complaint.severityScore}/100
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="ops-panel">
        <h3>Department performance</h3>

        <div className="department-bars">
          {report.departmentReports.map((department) => (
            <div className="department-row" key={department.department}>
              <div className="department-meta">
                <strong>{department.department}</strong>
                <span>
                  {department.total} total · {department.pending} pending ·{" "}
                  {department.slaBreached} breached
                </span>
              </div>

              <div className="bar-track">
                <div
                  className={`bar-fill ${scoreTone(department.efficiencyScore)}`}
                  style={{ width: `${Math.min(100, department.efficiencyScore)}%` }}
                />
              </div>

              <span className={`badge ${scoreTone(department.efficiencyScore)}`}>
                {department.efficiencyScore}/100
              </span>
            </div>
          ))}
        </div>
      </div>

      <div className="ops-panel">
        <h3>AI governance recommendations</h3>

        <div className="recommendation-list">
          {report.recommendations.map((recommendation, index) => (
            <div className="recommendation-item" key={recommendation}>
              <span>{index + 1}</span>
              <p>{recommendation}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}