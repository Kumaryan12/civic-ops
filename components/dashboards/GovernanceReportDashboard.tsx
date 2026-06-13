// components/dashboards/GovernanceReportDashboard.tsx
"use client";

import { useState } from "react";
import type { TransparencyReport } from "@/types";
import MetricCard from "@/components/shared/MetricCard";
import ReportBox from "@/components/shared/ReportBox";

interface GovernanceReportDashboardProps {
  report: TransparencyReport;
  reportText: string;
  isGeneratingReport?: boolean;
  onGenerateReport?: () => void | Promise<void>;
  onReviewDashboard: () => void;
}

export default function GovernanceReportDashboard({
  report,
  reportText,
  isGeneratingReport = false,
  onGenerateReport,
  onReviewDashboard,
}: GovernanceReportDashboardProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(reportText);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error("Failed to copy report text", err);
    }
  };

  return (
    <section style={{ display: "flex", flexDirection: "column", gap: "24px" }}>
      {/* Header */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end" }}>
        <div>
          <h2 style={{ margin: 0, fontSize: "24px" }}>Governance Transparency Report</h2>
          <p className="text-muted" style={{ margin: "6px 0 0", fontSize: "13px", maxWidth: "600px", lineHeight: "1.5" }}>
            Public-safe civic service summary with department performance and SLA compliance.
          </p>
        </div>

        <button className="btn secondary" onClick={onReviewDashboard} style={{ height: "fit-content" }}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ marginRight: "6px" }}><line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/></svg>
          Back to Operations
        </button>
      </div>

      {/* Top Level Metrics */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))", gap: "16px" }}>
        <MetricCard
          label="Total Complaints"
          value={report.totalComplaints}
          variant="neutral"
        />
        <MetricCard 
          label="Resolved Cases" 
          value={report.resolvedComplaints} 
          variant="success" 
        />
        <MetricCard 
          label="Critical Incidents" 
          value={report.criticalComplaints} 
          variant={report.criticalComplaints > 0 ? "warning" : "success"} 
        />
        <MetricCard 
          label="Overall SLA Compliance" 
          value={`${report.slaComplianceRate}%`} 
          variant={report.slaComplianceRate >= 90 ? "success" : "critical"} 
        />
      </div>

      {/* Main Content Layout */}
      <div style={{ display: "grid", gridTemplateColumns: "minmax(0, 1fr) minmax(0, 1.2fr)", gap: "24px", alignItems: "start" }}>
        
        {/* Left Column: Data Audits & Insights */}
        <div style={{ display: "flex", flexDirection: "column", gap: "24px" }}>
          
          {/* Department Performance */}
          <div className="card" style={{ padding: "20px" }}>
            <h3 style={{ margin: "0 0 16px", fontSize: "16px" }}>Department performance</h3>
            
            <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
              {report.departmentReports.length === 0 ? (
                <p className="small text-muted">No department data available yet.</p>
              ) : (
                report.departmentReports.map((dept) => (
                  <div key={dept.department} style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end" }}>
                      <strong style={{ fontSize: "13px" }}>{dept.department}</strong>
                      <span className="text-muted" style={{ fontSize: "11px", fontWeight: 600 }}>{dept.efficiencyScore}/100</span>
                    </div>
                    
                    {/* Progress Bar */}
                    <div style={{ width: "100%", height: "6px", background: "var(--bg)", borderRadius: "999px", overflow: "hidden" }}>
                      <div 
                        style={{ 
                          width: `${dept.efficiencyScore}%`, 
                          height: "100%", 
                          background: dept.efficiencyScore >= 80 ? "var(--success)" : dept.efficiencyScore >= 50 ? "var(--warning)" : "var(--critical)",
                          borderRadius: "999px"
                        }} 
                      />
                    </div>

                    <div style={{ display: "flex", justifyContent: "space-between", fontSize: "11px", color: "var(--muted)" }}>
                      <span>{dept.total} Total</span>
                      <span>{dept.pending} Pending</span>
                      <span style={{ color: dept.slaBreached > 0 ? "var(--critical)" : "inherit" }}>{dept.slaBreached} Breached</span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Top Civic Issues */}
          <div className="card" style={{ padding: "20px" }}>
            <h3 style={{ margin: "0 0 16px", fontSize: "16px" }}>Highest Volume Issues</h3>
            
            <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
              {report.topIssues.length === 0 ? (
                <p className="small text-muted">No issue data available yet.</p>
              ) : (
                report.topIssues.map((issue, index) => (
                  <div 
                    key={issue.label}
                    style={{ 
                      display: "flex", 
                      alignItems: "center", 
                      gap: "12px", 
                      padding: "10px 12px", 
                      background: "var(--bg-soft)", 
                      borderRadius: "var(--radius-sm)", 
                      border: "1px solid var(--border)" 
                    }}
                  >
                    <div style={{ display: "grid", placeItems: "center", width: "24px", height: "24px", background: "var(--bg)", borderRadius: "4px", fontSize: "11px", fontWeight: 700, color: "var(--muted)" }}>
                      {index + 1}
                    </div>
                    <strong style={{ fontSize: "13px", flex: 1 }}>{issue.label}</strong>
                    <span className="badge neutral">{issue.count} Reports</span>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* AI Recommendations */}
          <div className="card" style={{ padding: "20px" }}>
            <h3 style={{ margin: "0 0 16px", fontSize: "16px", display: "flex", alignItems: "center", gap: "8px" }}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--brand)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>
              Aggregate recommendations
            </h3>
            
            <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
              {report.recommendations.length === 0 ? (
                <p className="small text-muted">No recommendations generated.</p>
              ) : (
                report.recommendations.map((recommendation, index) => (
                  <div 
                    key={index}
                    style={{ 
                      padding: "12px", 
                      background: "rgba(14, 165, 233, 0.05)", 
                      border: "1px solid rgba(14, 165, 233, 0.15)", 
                      borderRadius: "var(--radius-sm)",
                      display: "flex",
                      gap: "12px",
                      alignItems: "flex-start"
                    }}
                  >
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--brand)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0, marginTop: "2px" }}><polyline points="9 11 12 14 22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/></svg>
                    <p style={{ margin: 0, fontSize: "13px", color: "var(--text)", lineHeight: "1.5" }}>
                      {recommendation}
                    </p>
                  </div>
                ))
              )}
            </div>
          </div>

        </div>

        {/* Right Column: Report Viewer */}
        <div style={{ position: "sticky", top: "24px" }}>
          <div className="card" style={{ display: "flex", flexDirection: "column", padding: "0", overflow: "hidden" }}>
            
            {/* Viewer Header */}
            <div style={{ padding: "16px 20px", borderBottom: "1px solid var(--border)", background: "var(--bg-soft)", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <div>
                <h3 style={{ margin: "0 0 4px", fontSize: "15px", display: "flex", alignItems: "center", gap: "6px" }}>
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/><polyline points="10 9 9 9 8 9"/></svg>
                  Generated Public Report
                </h3>
                <p className="text-muted" style={{ margin: 0, fontSize: "11px", textTransform: "uppercase", letterSpacing: "0.05em" }}>
                  Sanitized &bull; PII Removed
                </p>
              </div>

              <div style={{ display: "flex", gap: "8px" }}>
                {onGenerateReport && (
                  <button
                    className="btn secondary"
                    onClick={onGenerateReport}
                    disabled={isGeneratingReport}
                  >
                    {isGeneratingReport ? "Generating..." : "Generate report"}
                  </button>
                )}

                <button 
                  className={`btn ${copied ? "primary" : ""}`} 
                  onClick={handleCopy}
                  style={{ transition: "all 0.2s ease" }}
                >
                  {copied ? (
                    <>
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" style={{ marginRight: "6px" }}><polyline points="20 6 9 17 4 12"/></svg>
                      Copied!
                    </>
                  ) : (
                    <>
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ marginRight: "6px" }}><rect x="9" y="9" width="13" height="13" rx="2" ry="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>
                      Copy to Clipboard
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* Viewer Body */}
            <div style={{ padding: "20px", background: "var(--bg)", maxHeight: "calc(100vh - 200px)", overflowY: "auto" }}>
              <ReportBox text={reportText} />
            </div>

          </div>
        </div>

      </div>
    </section>
  );
}
