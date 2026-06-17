"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useState } from "react";
import {
  ArrowLeft,
  BarChart3,
  CheckCircle2,
  ClipboardCopy,
  ExternalLink,
  FileText,
  Landmark,
  MapPinned,
  RefreshCcw,
  ShieldCheck,
  Siren,
} from "lucide-react";

import type { Complaint, TransparencyReport } from "@/types";
import { getSlaBadge } from "@/lib/utils/dashboardUtils";
import { formatDate, toneClass } from "@/lib/utils/formatters";

const RealCityMap = dynamic(() => import("@/components/civic/RealCityMap"), {
  ssr: false,
  loading: () => (
    <div className="intelligence-map-loading">
      <span>Loading governance map...</span>
    </div>
  ),
});

interface GovernanceReportDashboardProps {
  complaints: Complaint[];
  report: TransparencyReport;
  reportText: string;
  isGeneratingReport?: boolean;
  onGenerateReport?: () => void | Promise<void>;
  onReviewDashboard: () => void;
}

type Tone = "neutral" | "brand" | "success" | "warning" | "critical";

function toneColor(tone: Tone) {
  return tone === "neutral" ? "var(--text)" : `var(--${tone})`;
}

function MetricTile({
  label,
  value,
  helper,
  tone = "neutral",
}: {
  label: string;
  value: string | number;
  helper: string;
  tone?: Tone;
}) {
  return (
    <div className="governance-metric">
      <span>{label}</span>
      <strong style={{ color: toneColor(tone) }}>{value}</strong>
      <p>{helper}</p>
    </div>
  );
}

function ProgressBar({ value, tone }: { value: number; tone: Tone }) {
  return (
    <div className="governance-progress">
      <div
        style={{
          width: `${Math.max(0, Math.min(100, value))}%`,
          background: toneColor(tone),
        }}
      />
    </div>
  );
}

function getEfficiencyTone(score: number): Tone {
  if (score >= 80) return "success";
  if (score >= 50) return "warning";
  return "critical";
}

function coordinateLabel(complaint: Complaint) {
  return `${complaint.latitude.toFixed(5)}, ${complaint.longitude.toFixed(5)}`;
}

function isOpenComplaint(complaint: Complaint) {
  return !["Resolved", "Citizen Verified", "Closed"].includes(complaint.status);
}

export default function GovernanceReportDashboard({
  complaints,
  report,
  reportText,
  isGeneratingReport = false,
  onGenerateReport,
  onReviewDashboard,
}: GovernanceReportDashboardProps) {
  const [copied, setCopied] = useState(false);
  const [selectedComplaintId, setSelectedComplaintId] = useState<string | null>(
    complaints[0]?.id ?? null
  );

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(reportText);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error("Failed to copy report text", err);
    }
  };

  const unresolvedRate =
    report.totalComplaints === 0
      ? 0
      : Math.round((report.pendingComplaints / report.totalComplaints) * 100);
  const topWard = report.wardReports[0];
  const topIssue = report.topIssues[0];
  const worstDepartment = [...report.departmentReports].sort(
    (a, b) => a.efficiencyScore - b.efficiencyScore
  )[0];
  const slaTone: Tone = report.slaComplianceRate >= 90 ? "success" : "warning";
  const selectedComplaint =
    complaints.find((complaint) => complaint.id === selectedComplaintId) ??
    complaints[0] ??
    null;
  const governanceMapComplaints = [...complaints].sort((a, b) => {
    const openDiff = Number(isOpenComplaint(b)) - Number(isOpenComplaint(a));

    if (openDiff !== 0) return openDiff;

    return b.severityScore - a.severityScore;
  });

  const selectComplaint = (id: string) => {
    setSelectedComplaintId(id);
  };

  return (
    <section className="governance-dashboard">
      <div className="governance-hero-panel">
        <div>
          <span className="system-label">Governance intelligence</span>
          <h2>Civic Accountability Report</h2>
          <p>
            A public-safe view of city performance: SLA compliance, ward
            hotspots, department efficiency, escalation pressure, and
            recommended governance action.
          </p>
        </div>

        <div className="governance-actions">
          <button className="btn secondary" onClick={onReviewDashboard}>
            <ArrowLeft size={16} />
            Operations
          </button>
          <Link className="btn secondary" href="/transparency">
            <ExternalLink size={16} />
            Public view
          </Link>
          {onGenerateReport && (
            <button
              className="btn secondary"
              onClick={onGenerateReport}
              disabled={isGeneratingReport}
            >
              <RefreshCcw size={16} />
              {isGeneratingReport ? "Generating..." : "Regenerate"}
            </button>
          )}
        </div>
      </div>

      <div className="governance-scoreboard">
        <div className="governance-score-card">
          <div
            className="governance-score-ring"
            style={{
              background: `conic-gradient(${toneColor(slaTone)} ${
                report.slaComplianceRate * 3.6
              }deg, var(--bg) 0deg)`,
            }}
          >
            <div>
              <strong>{report.slaComplianceRate}%</strong>
              <span>SLA</span>
            </div>
          </div>
          <div>
            <span className="system-label">Service health</span>
            <h3>
              {report.slaComplianceRate >= 90
                ? "Response system is healthy"
                : "SLA pressure needs review"}
            </h3>
            <p className="text-muted">
              {report.slaBreachedComplaints} breached,{" "}
              {report.escalatedComplaints} escalated, {unresolvedRate}% still
              pending.
            </p>
          </div>
        </div>

        <MetricTile
          label="Total"
          value={report.totalComplaints}
          helper="Complaints in the report window"
        />
        <MetricTile
          label="Resolved"
          value={report.resolvedComplaints}
          helper="Verified, resolved, or closed"
          tone="success"
        />
        <MetricTile
          label="Critical"
          value={report.criticalComplaints}
          helper="Public safety priority"
          tone={report.criticalComplaints > 0 ? "critical" : "success"}
        />
      </div>

      <div className="governance-insight-grid">
        <div className="governance-insight-card">
          <MapPinned size={18} />
          <span>Top hotspot</span>
          <strong>{topWard?.ward ?? "No ward data"}</strong>
          <p>
            {topWard
              ? `${topWard.total} total, ${topWard.pending} pending, ${topWard.critical} critical`
              : "No ward-level complaints yet."}
          </p>
        </div>
        <div className="governance-insight-card">
          <BarChart3 size={18} />
          <span>Highest issue category</span>
          <strong>{topIssue?.label ?? "No issue data"}</strong>
          <p>{topIssue ? `${topIssue.count} public reports` : "No issue mix yet."}</p>
        </div>
        <div className="governance-insight-card">
          <Siren size={18} />
          <span>Department needing attention</span>
          <strong>{worstDepartment?.department ?? "No department data"}</strong>
          <p>
            {worstDepartment
              ? `${worstDepartment.efficiencyScore}/100 efficiency, ${worstDepartment.slaBreached} SLA breached`
              : "No department metrics yet."}
          </p>
        </div>
      </div>

      <div className="governance-gis-grid">
        <div className="intelligence-map-card governance-map-card">
          <div className="intelligence-map-header">
            <div>
              <span className="system-label">Geographic accountability</span>
              <h3>Complaint locations by coordinate</h3>
            </div>
            <span className="badge neutral">
              {complaints.length} mapped complaint(s)
            </span>
          </div>

          <div className="governance-map-shell">
            <RealCityMap
              complaints={governanceMapComplaints}
              predictedRisks={[]}
              selectedComplaintId={selectedComplaint?.id}
              onSelectComplaint={selectComplaint}
            />
          </div>

          <div className="intelligence-map-legend">
            <span><i className="legend-dot critical" />Critical</span>
            <span><i className="legend-dot warning" />High</span>
            <span><i className="legend-dot brand" />Active</span>
          </div>
        </div>

        <div className="card governance-coordinate-panel">
          <div className="section-head">
            <div>
              <span className="system-label">Coordinate drilldown</span>
              <h3>Click a complaint to locate it</h3>
            </div>
            <MapPinned size={18} color="var(--brand)" />
          </div>

          {selectedComplaint ? (
            <div className="selected-coordinate governance-selected-coordinate">
              <strong>{coordinateLabel(selectedComplaint)}</strong>
              <span>
                {selectedComplaint.locationSource === "device"
                  ? "Citizen GPS coordinate"
                  : "Mapped civic reference coordinate"}
              </span>
              <p>{selectedComplaint.issueLabel} · {selectedComplaint.ward}</p>
            </div>
          ) : (
            <p className="text-muted">No complaint coordinate selected.</p>
          )}

          <div className="governance-coordinate-list">
            {governanceMapComplaints.length === 0 ? (
              <p className="text-muted">No complaint coordinates available yet.</p>
            ) : (
              governanceMapComplaints.slice(0, 8).map((complaint) => {
                const sla = getSlaBadge(complaint);
                const isSelected = selectedComplaint?.id === complaint.id;

                return (
                  <button
                    key={complaint.id}
                    className={`governance-coordinate-row ${
                      isSelected ? "active" : ""
                    }`}
                    type="button"
                    onClick={() => selectComplaint(complaint.id)}
                  >
                    <div>
                      <strong>{complaint.issueLabel}</strong>
                      <span>{coordinateLabel(complaint)}</span>
                      <p>
                        {complaint.ward} · {complaint.departmentName} ·{" "}
                        {formatDate(complaint.slaDeadline)}
                      </p>
                    </div>
                    <div>
                      <span className={`badge ${toneClass(complaint.priority)}`}>
                        {complaint.priority}
                      </span>
                      <span className={`badge ${sla.tone}`}>{sla.label}</span>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>
      </div>

      <div className="governance-main-grid">
        <div className="governance-column">
          <div className="card governance-section-card">
            <div className="section-head">
              <div>
                <span className="system-label">Department delivery</span>
                <h3>Efficiency and backlog</h3>
              </div>
              <Landmark size={18} color="var(--brand)" />
            </div>

            <div className="governance-list">
              {report.departmentReports.length === 0 ? (
                <p className="text-muted">No department data available yet.</p>
              ) : (
                report.departmentReports.map((dept) => {
                  const tone = getEfficiencyTone(dept.efficiencyScore);

                  return (
                    <div className="governance-department-row" key={dept.department}>
                      <div>
                        <strong>{dept.department}</strong>
                        <span>
                          {dept.total} total · {dept.pending} pending ·{" "}
                          {dept.slaBreached} breached
                        </span>
                      </div>
                      <ProgressBar value={dept.efficiencyScore} tone={tone} />
                      <span className="badge neutral">
                        {dept.efficiencyScore}/100
                      </span>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          <div className="card governance-section-card">
            <div className="section-head">
              <div>
                <span className="system-label">Ward pressure</span>
                <h3>Hotspot ranking</h3>
              </div>
              <MapPinned size={18} color="var(--brand)" />
            </div>

            <div className="governance-list">
              {report.wardReports.length === 0 ? (
                <p className="text-muted">No ward-level data available yet.</p>
              ) : (
                report.wardReports.map((ward, index) => (
                  <div className="governance-rank-row" key={ward.ward}>
                    <span>{index + 1}</span>
                    <div>
                      <strong>{ward.ward}</strong>
                      <p>
                        {ward.total} total · {ward.pending} pending ·{" "}
                        {ward.critical} critical
                      </p>
                    </div>
                    <span
                      className={`badge ${
                        ward.critical > 0 ? "critical" : "neutral"
                      }`}
                    >
                      {ward.critical > 0 ? "Critical" : "Stable"}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        <div className="governance-column">
          <div className="card governance-section-card">
            <div className="section-head">
              <div>
                <span className="system-label">Issue mix</span>
                <h3>Most reported categories</h3>
              </div>
              <BarChart3 size={18} color="var(--brand)" />
            </div>

            <div className="governance-list">
              {report.topIssues.length === 0 ? (
                <p className="text-muted">No issue data available yet.</p>
              ) : (
                report.topIssues.map((issue, index) => {
                  const max = Math.max(
                    ...report.topIssues.map((item) => item.count)
                  );
                  const share = max === 0 ? 0 : (issue.count / max) * 100;

                  return (
                    <div className="governance-issue-row" key={issue.label}>
                      <div>
                        <span>{index + 1}</span>
                        <strong>{issue.label}</strong>
                      </div>
                      <ProgressBar value={share} tone="brand" />
                      <span className="badge neutral">{issue.count} reports</span>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          <div className="card governance-section-card">
            <div className="section-head">
              <div>
                <span className="system-label">Recommended action</span>
                <h3>Governance priorities</h3>
              </div>
              <ShieldCheck size={18} color="var(--success)" />
            </div>

            <div className="governance-recommendations">
              {report.recommendations.length === 0 ? (
                <p className="text-muted">No recommendations generated.</p>
              ) : (
                report.recommendations.map((recommendation, index) => (
                  <div key={recommendation}>
                    <CheckCircle2 size={16} />
                    <p>
                      <strong>Action {index + 1}:</strong> {recommendation}
                    </p>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="card governance-report-panel">
            <div className="governance-report-header">
              <div>
                <span className="system-label">Published brief</span>
                <h3>
                  <FileText size={17} />
                  PII-safe governance report
                </h3>
              </div>
              <button
                className={`btn ${copied ? "primary" : "secondary"}`}
                onClick={handleCopy}
              >
                <ClipboardCopy size={16} />
                {copied ? "Copied" : "Copy"}
              </button>
            </div>

            <pre>{reportText}</pre>
          </div>
        </div>
      </div>
    </section>
  );
}
