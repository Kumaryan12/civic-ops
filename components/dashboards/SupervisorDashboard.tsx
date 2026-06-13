// components/dashboards/SupervisorDashboard.tsx
"use client";

import type { Complaint, TransparencyReport } from "@/types";
import { getHoursUntilDeadline, getSlaState } from "@/lib/agents";
import { toneClass } from "@/lib/utils/formatters";
import MetricCard from "@/components/shared/MetricCard";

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
    return { text: `SLA breached ${Math.abs(hours)} hour(s) ago`, color: "var(--critical)" };
  }

  if (state === "at_risk") {
    return { text: `SLA breach risk: ${hours} hour(s) left`, color: "var(--warning)" };
  }

  if (complaint.priority === "Critical") {
    return { text: "Critical public safety issue", color: "var(--critical)" };
  }

  if (complaint.duplicateCount >= 5) {
    return { text: `${complaint.duplicateCount} similar citizen reports`, color: "var(--warning)" };
  }

  return { text: "Supervisor review required", color: "var(--text)" };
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
    <section style={{ display: "flex", flexDirection: "column", gap: "24px" }}>
      {/* Header */}
      <div>
        <span className="text-brand" style={{ fontSize: "11px", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.05em", display: "block", marginBottom: "6px" }}>
          Supervisor desk
        </span>
        <h2 style={{ margin: 0, fontSize: "24px" }}>Escalated and delayed cases</h2>
      </div>

      {/* Metrics Row */}
      <div className="grid three">
        <MetricCard 
          label="Active Escalations" 
          value={escalatedCount} 
          variant={escalatedCount > 0 ? "warning" : "success"}
        />
        <MetricCard 
          label="SLA Breached" 
          value={breachedCount} 
          variant={breachedCount > 0 ? "critical" : "success"}
        />
        <MetricCard 
          label="Critical Priority Open" 
          value={criticalCount} 
          variant={criticalCount > 0 ? "critical" : "success"}
        />
      </div>

      {/* Main Workspace */}
      <div style={{ display: "grid", gridTemplateColumns: "minmax(0, 1fr) minmax(0, 1.2fr)", gap: "24px", alignItems: "start" }}>
        
        {/* Left Column: Priority Queue */}
        <div className="card" style={{ padding: "20px", display: "flex", flexDirection: "column", maxHeight: "600px" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px" }}>
            <h3 style={{ margin: 0, fontSize: "16px" }}>Action Queue</h3>
            <span className="badge neutral">{supervisorQueue.length} Pending</span>
          </div>

          <div style={{ overflowY: "auto", display: "flex", flexDirection: "column", gap: "10px", paddingRight: "4px" }}>
            {supervisorQueue.length === 0 ? (
              <div style={{ border: "1px dashed var(--border-focus)", borderRadius: "var(--radius-sm)", padding: "32px 16px", textAlign: "center", marginTop: "8px" }}>
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="var(--success)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ margin: "0 auto 8px" }}><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>
                <strong style={{ fontSize: "13px", color: "var(--text)", display: "block" }}>Zero Exceptions</strong>
                <p className="text-muted" style={{ margin: "4px 0 0", fontSize: "12px" }}>No supervisor-level interventions required.</p>
              </div>
            ) : (
              supervisorQueue.map((complaint) => {
                const isSelected = selectedComplaint?.id === complaint.id;
                const riskReason = getRiskReason(complaint);

                return (
                  <button
                    key={complaint.id}
                    type="button"
                    onClick={() => onSelectComplaint(complaint.id)}
                    style={{
                      display: "flex",
                      flexDirection: "column",
                      gap: "10px",
                      width: "100%",
                      padding: "16px",
                      background: isSelected ? "var(--card-hover)" : "var(--bg-soft)",
                      border: `1px solid ${isSelected ? "var(--brand)" : "var(--border)"}`,
                      borderRadius: "var(--radius-sm)",
                      textAlign: "left",
                      transition: "all 0.15s ease",
                      cursor: "pointer"
                    }}
                  >
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "12px" }}>
                      <strong style={{ fontSize: "14px", color: isSelected ? "var(--brand)" : "var(--text)", lineHeight: "1.3" }}>
                        {complaint.issueLabel}
                      </strong>
                      <div style={{ display: "flex", gap: "6px", flexShrink: 0, flexWrap: "wrap", justifyContent: "flex-end" }}>
                        {complaint.escalationLevel > 0 && <span className="badge warning">L{complaint.escalationLevel}</span>}
                        {getSlaState(complaint) === "breached" && <span className="badge critical">Breached</span>}
                      </div>
                    </div>

                    <div style={{ display: "flex", alignItems: "center", gap: "6px", fontSize: "12px", color: riskReason.color }}>
                      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>
                      {riskReason.text}
                    </div>

                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: "4px" }}>
                      <span className="text-muted" style={{ fontSize: "11px", fontFamily: "monospace" }}>
                        {complaint.id}
                      </span>
                      <span className="text-muted" style={{ fontSize: "11px" }}>
                        {complaint.departmentName} &bull; {complaint.ward}
                      </span>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* Right Column: Action Panel */}
        <div style={{ display: "flex", flexDirection: "column", gap: "24px" }}>
          {!selectedComplaint ? (
            <div className="card" style={{ borderStyle: "dashed", borderColor: "var(--border-focus)", textAlign: "center", padding: "64px 24px", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center" }}>
              <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="var(--border-focus)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" style={{ marginBottom: "12px" }}><rect x="3" y="3" width="18" height="18" rx="2" ry="2"/><line x1="3" y1="9" x2="21" y2="9"/><line x1="9" y1="21" x2="9" y2="9"/></svg>
              <strong style={{ fontSize: "15px", color: "var(--text)" }}>No escalation selected</strong>
              <p className="text-muted" style={{ margin: "6px 0 0", fontSize: "13px", maxWidth: "280px" }}>Select a case to review the delay or escalation reason.</p>
            </div>
          ) : (
            <div className="card" style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
              
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                <div>
                  <span className="text-brand" style={{ fontSize: "11px", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.05em", display: "block", marginBottom: "6px" }}>Exception Details</span>
                  <h3 style={{ margin: 0, fontSize: "20px" }}>{selectedComplaint.issueLabel}</h3>
                </div>
                <span className={`badge ${toneClass(selectedComplaint.priority)}`}>
                  {selectedComplaint.priority}
                </span>
              </div>

              <div style={{ padding: "16px", background: "rgba(225, 29, 72, 0.05)", border: "1px solid rgba(225, 29, 72, 0.2)", borderRadius: "var(--radius-md)" }}>
                <strong style={{ display: "block", fontSize: "11px", color: "var(--critical)", textTransform: "uppercase", letterSpacing: "0.05em", marginBottom: "6px" }}>Trigger Reason</strong>
                <p style={{ margin: 0, fontSize: "14px", color: "var(--text)" }}>{getRiskReason(selectedComplaint).text}</p>
              </div>

              <p className="text-muted" style={{ margin: 0, fontSize: "14px", lineHeight: "1.6" }}>{selectedComplaint.description}</p>

              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))", gap: "16px", padding: "16px", background: "var(--bg-soft)", borderRadius: "var(--radius-md)", border: "1px solid var(--border)" }}>
                <div>
                  <span className="text-muted" style={{ display: "block", fontSize: "11px", textTransform: "uppercase", letterSpacing: "0.05em", marginBottom: "4px" }}>Reference ID</span>
                  <strong style={{ fontSize: "13px", fontFamily: "monospace" }}>{selectedComplaint.id}</strong>
                </div>
                <div>
                  <span className="text-muted" style={{ display: "block", fontSize: "11px", textTransform: "uppercase", letterSpacing: "0.05em", marginBottom: "4px" }}>Current Stage</span>
                  <strong style={{ fontSize: "13px" }}>{selectedComplaint.status.replace(/_/g, " ")}</strong>
                </div>
                <div>
                  <span className="text-muted" style={{ display: "block", fontSize: "11px", textTransform: "uppercase", letterSpacing: "0.05em", marginBottom: "4px" }}>Department</span>
                  <strong style={{ fontSize: "13px" }}>{selectedComplaint.departmentName}</strong>
                </div>
                <div>
                  <span className="text-muted" style={{ display: "block", fontSize: "11px", textTransform: "uppercase", letterSpacing: "0.05em", marginBottom: "4px" }}>Similar Reports</span>
                  <strong style={{ fontSize: "13px" }}>{selectedComplaint.duplicateCount}</strong>
                </div>
              </div>

              <div style={{ display: "flex", gap: "12px", marginTop: "8px", paddingTop: "20px", borderTop: "1px solid var(--border)" }}>
                <button className="btn primary" onClick={() => onProgress(selectedComplaint.id)} style={{ flex: 1 }}>
                  Approve urgent action
                </button>
                <button className="btn secondary" onClick={() => onEscalate(selectedComplaint.id)} style={{ color: "var(--critical)", borderColor: "rgba(225, 29, 72, 0.3)" }}>
                  Escalate level
                </button>
                <button className="btn secondary" onClick={() => onProgress(selectedComplaint.id)}>
                  Send back to department
                </button>
              </div>

            </div>
          )}
        </div>
      </div>

      {/* Department Intelligence */}
      <div className="card">
        <div style={{ marginBottom: "20px" }}>
          <h2 style={{ margin: "0 0 4px", fontSize: "18px" }}>Department delay summary</h2>
          <p className="text-muted" style={{ margin: 0, fontSize: "13px" }}>Backlog and SLA performance by department.</p>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: "16px" }}>
          {report.departmentReports.map((department) => (
            <div key={department.department} style={{ padding: "16px", border: "1px solid var(--border)", borderRadius: "var(--radius-md)", background: "var(--bg-soft)", display: "flex", flexDirection: "column", gap: "12px" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                <span style={{ fontSize: "14px", fontWeight: 600, color: "var(--text)", lineHeight: "1.3" }}>{department.department}</span>
                <span className={`badge ${department.efficiencyScore >= 80 ? "success" : department.efficiencyScore >= 50 ? "warning" : "critical"}`} style={{ flexShrink: 0 }}>
                  {department.efficiencyScore}/100
                </span>
              </div>
              
              <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: "8px", borderTop: "1px solid var(--border)", paddingTop: "12px" }}>
                <div>
                  <span className="text-muted" style={{ display: "block", fontSize: "10px", textTransform: "uppercase" }}>Total</span>
                  <strong style={{ fontSize: "14px" }}>{department.total}</strong>
                </div>
                <div>
                  <span className="text-muted" style={{ display: "block", fontSize: "10px", textTransform: "uppercase" }}>Pending</span>
                  <strong style={{ fontSize: "14px", color: department.pending > 0 ? "var(--warning)" : "inherit" }}>{department.pending}</strong>
                </div>
                <div>
                  <span className="text-muted" style={{ display: "block", fontSize: "10px", textTransform: "uppercase" }}>Breached</span>
                  <strong style={{ fontSize: "14px", color: department.slaBreached > 0 ? "var(--critical)" : "inherit" }}>{department.slaBreached}</strong>
                </div>
              </div>
            </div>
          ))}
        </div>

        {worstDepartment && (
          <div style={{ marginTop: "24px", display: "flex", alignItems: "flex-start", gap: "12px", padding: "16px", background: "rgba(14, 165, 233, 0.05)", border: "1px solid rgba(14, 165, 233, 0.2)", borderRadius: "var(--radius-md)" }}>
            <div style={{ background: "rgba(14, 165, 233, 0.1)", color: "var(--brand)", padding: "8px", borderRadius: "8px" }}>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><path d="M12 16v-4"/><path d="M12 8h.01"/></svg>
            </div>
            <div>
              <strong style={{ display: "block", fontSize: "14px", color: "var(--text)", marginBottom: "4px" }}>AI Recommendation</strong>
              <p className="text-muted" style={{ margin: 0, fontSize: "13px", lineHeight: "1.5" }}>
                <strong>{worstDepartment.department}</strong> is currently operating with the lowest efficiency score across the network. Review pending assignments and manpower allocation to mitigate cascading SLA breaches.
              </p>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
