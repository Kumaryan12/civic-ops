// components/CitizenTrackingPanel.tsx
"use client";

import type { Complaint } from "@/types";
import { getHoursUntilDeadline, getSlaState } from "@/lib/agents";
import { toneClass } from "@/lib/utils/formatters";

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
    return { text: "Completed / Verified", color: "var(--success)" };
  }

  if (state === "breached") {
    return { 
      text: `Breached by ${Math.abs(hours)}h`, 
      color: "var(--critical)" 
    };
  }

  if (state === "at_risk") {
    return { text: `At risk (${hours}h left)`, color: "var(--warning)" };
  }

  return { text: `${hours}h remaining`, color: "var(--text)" };
}

export default function CitizenTrackingPanel({
  complaint,
  onVerify,
  onReject,
}: CitizenTrackingPanelProps) {
  // Premium Empty State
  if (!complaint) {
    return (
      <div 
        className="card" 
        style={{ 
          borderStyle: "dashed", 
          borderColor: "var(--border-focus)", 
          textAlign: "center", 
          padding: "64px 24px",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          height: "100%"
        }}
      >
        <svg 
          width="32" 
          height="32" 
          viewBox="0 0 24 24" 
          fill="none" 
          stroke="var(--border-focus)" 
          strokeWidth="1.5" 
          strokeLinecap="round" 
          strokeLinejoin="round"
          style={{ marginBottom: "12px" }}
        >
          <path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z" />
          <polyline points="14 2 14 8 20 8" />
          <line x1="16" y1="13" x2="8" y2="13" />
          <line x1="16" y1="17" x2="8" y2="17" />
          <line x1="10" y1="9" x2="8" y2="9" />
        </svg>
        <strong style={{ fontSize: "15px", color: "var(--text)" }}>Select a Tracking Record</strong>
        <p className="text-muted" style={{ margin: "6px 0 0", fontSize: "13px", maxWidth: "280px" }}>
          Submit a new report or search an existing ID to view live tracking details.
        </p>
      </div>
    );
  }

  const canVerify =
    complaint.status === "Resolved" ||
    complaint.status === "Citizen Verified" ||
    complaint.status === "Closed";

  const displayStatus = complaint.status
    .replace(/_/g, " ")
    .toLowerCase()
    .replace(/\b\w/g, (char) => char.toUpperCase());

  const slaInfo = getCitizenSlaMessage(complaint);

  return (
    <div className="card" style={{ display: "flex", flexDirection: "column", gap: "24px", height: "100%" }}>
      {/* Header */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
        <div>
          <span className="text-brand" style={{ fontSize: "11px", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.05em", display: "block", marginBottom: "6px" }}>
            Live Tracking
          </span>
          <h3 style={{ margin: 0, fontSize: "20px" }}>{complaint.issueLabel}</h3>
        </div>
        <span className={`badge ${toneClass(complaint.priority)}`}>
          {complaint.priority}
        </span>
      </div>

      <p className="text-muted" style={{ margin: 0, fontSize: "14px", lineHeight: "1.6" }}>
        {complaint.description}
      </p>

      {/* Metadata Grid */}
      <div 
        style={{ 
          display: "grid", 
          gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))", 
          gap: "16px", 
          padding: "16px", 
          background: "var(--bg-soft)", 
          borderRadius: "var(--radius-md)", 
          border: "1px solid var(--border)" 
        }}
      >
        <div>
          <span className="text-muted" style={{ display: "block", fontSize: "11px", textTransform: "uppercase", letterSpacing: "0.05em", marginBottom: "4px" }}>Reference ID</span>
          <strong style={{ fontSize: "13px", fontFamily: "monospace" }}>{complaint.id}</strong>
        </div>
        <div>
          <span className="text-muted" style={{ display: "block", fontSize: "11px", textTransform: "uppercase", letterSpacing: "0.05em", marginBottom: "4px" }}>Current Stage</span>
          <strong style={{ fontSize: "13px" }}>{displayStatus}</strong>
        </div>
        <div>
          <span className="text-muted" style={{ display: "block", fontSize: "11px", textTransform: "uppercase", letterSpacing: "0.05em", marginBottom: "4px" }}>Department</span>
          <strong style={{ fontSize: "13px" }}>{complaint.departmentName}</strong>
        </div>
        <div>
          <span className="text-muted" style={{ display: "block", fontSize: "11px", textTransform: "uppercase", letterSpacing: "0.05em", marginBottom: "4px" }}>Ward</span>
          <strong style={{ fontSize: "13px" }}>{complaint.ward}</strong>
        </div>
        <div>
          <span className="text-muted" style={{ display: "block", fontSize: "11px", textTransform: "uppercase", letterSpacing: "0.05em", marginBottom: "4px" }}>SLA Deadline</span>
          <strong style={{ fontSize: "13px" }}>{formatDate(complaint.slaDeadline)}</strong>
        </div>
        <div>
          <span className="text-muted" style={{ display: "block", fontSize: "11px", textTransform: "uppercase", letterSpacing: "0.05em", marginBottom: "4px" }}>SLA Status</span>
          <strong style={{ fontSize: "13px", color: slaInfo.color }}>{slaInfo.text}</strong>
        </div>
      </div>

      <div style={{ height: "1px", background: "var(--border)", margin: "4px 0" }} />

      {/* Timeline */}
      <div>
        <h4 style={{ margin: "0 0 20px", fontSize: "16px" }}>Status History</h4>
        
        <div style={{ position: "relative", display: "flex", flexDirection: "column", gap: "16px" }}>
          <div 
            style={{
              position: "absolute",
              left: "15px",
              top: "8px",
              bottom: "24px",
              width: "2px",
              background: "var(--border)",
              zIndex: 0
            }} 
          />

          {complaint.statusHistory.map((item, index) => {
            const isLatest = index === complaint.statusHistory.length - 1;
            
            return (
              <div key={`${item.at}-${index}`} style={{ display: "flex", gap: "16px", position: "relative", zIndex: 1 }}>
                <div 
                  style={{
                    width: "32px",
                    height: "32px",
                    borderRadius: "50%",
                    background: isLatest ? "var(--brand-muted)" : "var(--bg-soft)",
                    border: `2px solid ${isLatest ? "var(--brand)" : "var(--border-focus)"}`,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontSize: "12px",
                    fontWeight: "700",
                    color: isLatest ? "var(--brand)" : "var(--muted)",
                    flexShrink: 0,
                    marginTop: "2px"
                  }}
                >
                  {index + 1}
                </div>

                <div 
                  style={{
                    flex: 1,
                    background: "var(--bg-soft)",
                    border: `1px solid ${isLatest ? "var(--border-focus)" : "var(--border)"}`,
                    borderRadius: "var(--radius-md)",
                    padding: "16px",
                  }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "6px" }}>
                    <strong style={{ fontSize: "14px", color: isLatest ? "var(--text)" : "var(--muted)" }}>
                      {item.status.replace(/_/g, " ").replace(/\b\w/g, char => char.toUpperCase())}
                    </strong>
                    <span className="text-muted" style={{ fontSize: "11px", letterSpacing: "0.02em" }}>
                      {formatDate(item.at)}
                    </span>
                  </div>
                  
                  <p className="text-muted" style={{ margin: "0 0 8px", fontSize: "13px", lineHeight: "1.5" }}>
                    {item.note}
                  </p>
                  
                  <div style={{ display: "flex", alignItems: "center", gap: "6px", fontSize: "11px", color: "var(--muted)" }}>
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>
                    Actor: <span style={{ fontWeight: 600, color: "var(--soft)" }}>{item.by}</span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Verification Panel */}
      <div style={{ marginTop: "auto", paddingTop: "16px" }}>
        <div 
          style={{ 
            padding: "20px", 
            border: "1px solid var(--border-focus)", 
            borderRadius: "var(--radius-md)", 
            background: "var(--bg-soft)", 
            display: "flex", 
            flexDirection: "column", 
            gap: "16px" 
          }}
        >
          <div>
            <h4 style={{ margin: "0 0 6px", fontSize: "15px", display: "flex", alignItems: "center", gap: "8px" }}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--brand)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M12 22c5.523 0 10-4.477 10-10S17.523 2 12 2 2 6.477 2 12s4.477 10 10 10z"/><path d="M9 12l2 2 4-4"/></svg>
              Citizen Verification
            </h4>
            <p className="text-muted" style={{ margin: 0, fontSize: "13px", lineHeight: "1.5" }}>
              Confirm if the municipal team has completely resolved your issue. If you indicate the issue persists, the system will reopen and escalate your report automatically.
            </p>
          </div>

          <div style={{ display: "flex", gap: "12px", flexWrap: "wrap" }}>
            <button 
              className="btn primary" 
              onClick={onVerify} 
              disabled={!canVerify}
              style={{ flex: 1, opacity: !canVerify ? 0.5 : 1, cursor: !canVerify ? "not-allowed" : "pointer" }}
            >
              Yes, issue is fixed
            </button>
            <button 
              className="btn secondary" 
              onClick={onReject}
              style={{ flex: 1, borderColor: "rgba(225, 29, 72, 0.3)", color: "var(--critical)" }}
            >
              No, issue persists
            </button>
          </div>

          {!canVerify && (
            <div style={{ display: "flex", alignItems: "flex-start", gap: "8px", padding: "10px", background: "rgba(245, 158, 11, 0.05)", borderRadius: "var(--radius-sm)", border: "1px solid rgba(245, 158, 11, 0.2)" }}>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="var(--warning)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0, marginTop: "2px" }}><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
              <p style={{ margin: 0, fontSize: "11px", color: "var(--muted)", lineHeight: "1.4" }}>
                Verification becomes active once the officer marks the status as "Resolved". For this demo, clicking "No" will still bypass the lock and escalate the case.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}