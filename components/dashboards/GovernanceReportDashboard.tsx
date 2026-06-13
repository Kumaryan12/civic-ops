"use client";

import type { TransparencyReport } from "@/types";
import MetricCard from "@/components/shared/MetricCard";
import ReportBox from "@/components/shared/ReportBox";

interface GovernanceReportDashboardProps {
  report: TransparencyReport;
  reportText: string;
  onReviewDashboard: () => void;
}

export default function GovernanceReportDashboard({
  report,
  reportText,
  onReviewDashboard,
}: GovernanceReportDashboardProps) {
  return (
    <section className="grid two">
      <div className="card">
        <h2>Governance Report Dashboard</h2>

        <p>
          This dashboard converts live civic operations data into public
          accountability reports, ward-level summaries, department performance
          insights, and SLA compliance metrics.
        </p>

        <div className="grid three">
          <MetricCard label="Resolved" value={report.resolvedComplaints} />
          <MetricCard label="Critical" value={report.criticalComplaints} />
          <MetricCard label="SLA score" value={`${report.slaComplianceRate}%`} />
        </div>

        <h2 className="section-spacer">Top civic issues</h2>

        <div className="trace-list">
          {report.topIssues.length === 0 && (
            <p className="small">No issue data available yet.</p>
          )}

          {report.topIssues.map((issue, index) => (
            <div className="trace-step" key={issue.label}>
              <div className="trace-dot">{index + 1}</div>

              <div>
                <strong>{issue.label}</strong>
                <div className="small">{issue.count} complaint(s)</div>
              </div>
            </div>
          ))}
        </div>

        <h2 className="section-spacer">Department performance</h2>

        <div className="trace-list">
          {report.departmentReports.length === 0 && (
            <p className="small">No department data available yet.</p>
          )}

          {report.departmentReports.map((department) => (
            <div className="trace-step" key={department.department}>
              <div className="trace-dot">{department.efficiencyScore}</div>

              <div>
                <strong>{department.department}</strong>

                <div className="small">
                  {department.total} total · {department.pending} pending ·{" "}
                  {department.slaBreached} SLA breached ·{" "}
                  {department.efficiencyScore}/100 efficiency
                </div>
              </div>
            </div>
          ))}
        </div>

        <h2 className="section-spacer">AI governance recommendations</h2>

        <div className="trace-list">
          {report.recommendations.map((recommendation, index) => (
            <div className="trace-step" key={recommendation}>
              <div className="trace-dot">{index + 1}</div>

              <div>
                <strong>Recommendation</strong>
                <div className="small">{recommendation}</div>
              </div>
            </div>
          ))}
        </div>

        <div className="hero-actions">
          <button
            className="btn"
            onClick={() => navigator.clipboard.writeText(reportText)}
          >
            Copy public report
          </button>

          <button className="btn secondary" onClick={onReviewDashboard}>
            Review admin dashboard
          </button>
        </div>
      </div>

      <div className="card">
        <h2>Generated transparency report</h2>

        <p>
          This is a public-safe report. It contains aggregate performance data
          and does not expose private citizen contact details.
        </p>

        <ReportBox text={reportText} />
      </div>
    </section>
  );
}