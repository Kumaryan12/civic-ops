"use client";

import Link from "next/link";

import { getSlaState } from "@/lib/agents";
import { formatDate } from "@/lib/utils/formatters";
import { useCivicOpsState } from "@/hooks/useCivicOpsState";

function getVariant(value: number, threshold = 1) {
  return value >= threshold ? "warning" : "success";
}

function StatCard({
  label,
  value,
  helper,
  tone = "neutral",
}: {
  label: string;
  value: string | number;
  helper: string;
  tone?: "neutral" | "brand" | "success" | "warning" | "critical";
}) {
  const color = tone === "neutral" ? "var(--text)" : `var(--${tone})`;

  return (
    <div className="metric">
      <span>{label}</span>
      <strong style={{ color }}>{value}</strong>
      <p className="text-muted" style={{ margin: "8px 0 0", fontSize: "12px" }}>
        {helper}
      </p>
    </div>
  );
}

function ProgressBar({
  value,
  tone,
}: {
  value: number;
  tone: "success" | "warning" | "critical" | "brand";
}) {
  return (
    <div className="public-progress">
      <div
        style={{
          width: `${Math.max(0, Math.min(100, value))}%`,
          background: `var(--${tone})`,
        }}
      />
    </div>
  );
}

export default function PublicTransparencyPage() {
  const civic = useCivicOpsState();
  const complaints = civic.complaints;
  const report = civic.report;
  const activeComplaints = complaints.filter(
    (complaint) =>
      !["Resolved", "Citizen Verified", "Closed"].includes(complaint.status)
  );
  const recentEscalations = complaints.filter(
    (complaint) => complaint.escalationLevel > 0
  );
  const slaRisk = activeComplaints.filter((complaint) => {
    const state = getSlaState(complaint);
    return state === "at_risk" || state === "breached";
  });
  const lastUpdated =
    complaints.length > 0
      ? new Date(
          Math.max(
            ...complaints.map((complaint) =>
              new Date(complaint.updatedAt).getTime()
            )
          )
        ).toISOString()
      : new Date().toISOString();

  return (
    <main className="public-report-page">
      <section className="public-report-hero">
        <div>
          <span className="system-label">Greater Chennai demo transparency</span>
          <h1>Public Civic Grievance Report</h1>
          <p>
            Read-only, public-safe view of aggregate civic issue performance.
            Citizen identities, contact details, and raw complaint descriptions
            are intentionally excluded.
          </p>
        </div>

        <div className="public-report-actions">
          <span className="badge success">Public safe</span>
          <span className="badge neutral">
            {civic.isLoading ? "Updating..." : `Last updated ${formatDate(lastUpdated)}`}
          </span>
          <Link className="btn secondary" href="/citizen">
            Citizen portal
          </Link>
        </div>
      </section>

      <section className="public-stat-grid">
        <StatCard
          label="Total complaints"
          value={report.totalComplaints}
          helper="Aggregate reports in the current civic operations window."
        />
        <StatCard
          label="Resolved"
          value={report.resolvedComplaints}
          helper="Complaints marked resolved, verified, or closed."
          tone="success"
        />
        <StatCard
          label="Pending"
          value={report.pendingComplaints}
          helper="Open complaints still inside the operations queue."
          tone={getVariant(report.pendingComplaints, 1)}
        />
        <StatCard
          label="SLA compliance"
          value={`${report.slaComplianceRate}%`}
          helper="Share of complaints not currently breaching SLA."
          tone={report.slaComplianceRate >= 90 ? "success" : "warning"}
        />
        <StatCard
          label="Critical issues"
          value={report.criticalComplaints}
          helper="Public safety or high-impact cases."
          tone={report.criticalComplaints > 0 ? "critical" : "success"}
        />
        <StatCard
          label="Escalations"
          value={report.escalatedComplaints}
          helper="Complaints raised beyond normal queue handling."
          tone={report.escalatedComplaints > 0 ? "warning" : "success"}
        />
      </section>

      <section className="public-report-layout">
        <div className="public-report-stack">
          <div className="card">
            <div className="section-head">
              <div>
                <span className="system-label">Ward accountability</span>
                <h2>Ward hotspots</h2>
              </div>
            </div>

            <div className="public-list">
              {report.wardReports.map((ward) => (
                <div className="public-list-item" key={ward.ward}>
                  <div>
                    <strong>{ward.ward}</strong>
                    <p className="text-muted">
                      {ward.total} total · {ward.pending} pending ·{" "}
                      {ward.critical} critical
                    </p>
                  </div>
                  <span className="badge neutral">{ward.total} reports</span>
                </div>
              ))}
            </div>
          </div>

          <div className="card">
            <div className="section-head">
              <div>
                <span className="system-label">Issue mix</span>
                <h2>Top civic issues</h2>
              </div>
            </div>

            <div className="public-list">
              {report.topIssues.map((issue, index) => (
                <div className="public-list-item" key={issue.label}>
                  <div>
                    <strong>
                      {index + 1}. {issue.label}
                    </strong>
                    <p className="text-muted">
                      Recurring category for planning and prevention.
                    </p>
                  </div>
                  <span className="badge neutral">{issue.count} reports</span>
                </div>
              ))}
            </div>
          </div>

          <div className="card">
            <div className="section-head">
              <div>
                <span className="system-label">Escalation transparency</span>
                <h2>Recent escalations</h2>
              </div>
            </div>

            <div className="public-list">
              {recentEscalations.length === 0 ? (
                <p className="text-muted">No escalations in the public window.</p>
              ) : (
                recentEscalations.map((complaint) => (
                  <div className="public-list-item" key={complaint.id}>
                    <div>
                      <strong>{complaint.issueLabel}</strong>
                      <p className="text-muted">
                        {complaint.ward} · {complaint.departmentName} · level{" "}
                        {complaint.escalationLevel}
                      </p>
                    </div>
                    <span
                      className={`badge ${
                        getSlaState(complaint) === "breached"
                          ? "critical"
                          : "warning"
                      }`}
                    >
                      {getSlaState(complaint)}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        <div className="public-report-stack">
          <div className="card">
            <div className="section-head">
              <div>
                <span className="system-label">Department performance</span>
                <h2>Efficiency score</h2>
              </div>
            </div>

            <div className="public-list">
              {report.departmentReports.map((department) => {
                const tone =
                  department.efficiencyScore >= 80
                    ? "success"
                    : department.efficiencyScore >= 50
                    ? "warning"
                    : "critical";

                return (
                  <div
                    className="department-public-row"
                    key={department.department}
                  >
                    <div>
                      <strong>{department.department}</strong>
                      <p className="text-muted">
                        {department.total} total · {department.pending} pending ·{" "}
                        {department.slaBreached} breached
                      </p>
                    </div>
                    <ProgressBar value={department.efficiencyScore} tone={tone} />
                    <span className="badge neutral">
                      {department.efficiencyScore}/100
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="card">
            <div className="section-head">
              <div>
                <span className="system-label">SLA watch</span>
                <h2>At-risk complaints</h2>
              </div>
            </div>

            <div className="public-list">
              {slaRisk.length === 0 ? (
                <p className="text-muted">No SLA risk visible in this window.</p>
              ) : (
                slaRisk.map((complaint) => (
                  <div className="public-list-item" key={complaint.id}>
                    <div>
                      <strong>{complaint.issueLabel}</strong>
                      <p className="text-muted">
                        {complaint.ward} · {complaint.departmentName}
                      </p>
                    </div>
                    <span className="badge critical">{getSlaState(complaint)}</span>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="card public-text-report">
            <div className="section-head">
              <div>
                <span className="system-label">Published brief</span>
                <h2>Governance report text</h2>
              </div>
            </div>
            <pre>{civic.reportText}</pre>
          </div>
        </div>
      </section>
    </main>
  );
}
