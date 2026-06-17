// components/CitizenTrackingPanel.tsx
"use client";

import type { Complaint } from "@/types";
import { getHoursUntilDeadline, getSlaState } from "@/lib/agents";
import { formatDate, toneClass } from "@/lib/utils/formatters";
import {
  getMunicipalRoutingTarget,
  getWhatsappComplaintUrl,
} from "@/lib/services/municipalRouting";

interface CitizenTrackingPanelProps {
  complaint: Complaint | null;
  onVerify: () => void;
  onReject: () => void;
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

function JurisdictionField({
  label,
  value,
}: {
  label: string;
  value: string;
}) {
  return (
    <div>
      <span
        className="text-muted"
        style={{
          display: "block",
          fontSize: "11px",
          textTransform: "uppercase",
          letterSpacing: "0.05em",
          marginBottom: "4px",
        }}
      >
        {label}
      </span>
      <strong style={{ fontSize: "13px" }}>{value}</strong>
    </div>
  );
}

function formatNotificationEvent(event: string) {
  return event
    .replace(/_/g, " ")
    .replace(/\b\w/g, (char) => char.toUpperCase());
}

function getAuditTone(status: string) {
  if (status === "sent") return "var(--success)";
  if (status === "failed") return "var(--critical)";
  if (status === "manual") return "var(--brand)";
  return "var(--warning)";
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
        <strong style={{ fontSize: "15px", color: "var(--text)" }}>Track a complaint</strong>
        <p className="text-muted" style={{ margin: "6px 0 0", fontSize: "13px", maxWidth: "280px" }}>
          Submit a new report or search with your reference ID.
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
  const municipalTarget = getMunicipalRoutingTarget(complaint);
  const notificationAudit = [...(complaint.notificationAudit ?? [])].sort(
    (a, b) => new Date(a.at).getTime() - new Date(b.at).getTime()
  );
  const matchStatus =
    complaint.ward === "Jurisdiction pending"
      ? "Manual GCC verification required"
      : complaint.locationSource === "device"
      ? "GPS matched to nearest Chennai ward"
      : "Mapped from Chennai location text";

  return (
    <div className="card" style={{ display: "flex", flexDirection: "column", gap: "24px", height: "100%" }}>
      {/* Header */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
        <div>
          <span className="text-brand" style={{ fontSize: "11px", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.05em", display: "block", marginBottom: "6px" }}>
            Complaint status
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

      <div
        style={{
          padding: "18px",
          border: "1px solid rgba(14, 165, 233, 0.28)",
          borderRadius: "var(--radius-md)",
          background: "rgba(14, 165, 233, 0.07)",
          display: "flex",
          flexDirection: "column",
          gap: "16px",
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "flex-start",
            gap: "12px",
          }}
        >
          <div>
            <span
              className="text-brand"
              style={{
                fontSize: "11px",
                fontWeight: 700,
                textTransform: "uppercase",
                letterSpacing: "0.05em",
                display: "block",
                marginBottom: "4px",
              }}
            >
              Chennai jurisdiction match
            </span>
            <h4 style={{ margin: 0, fontSize: "15px" }}>
              {municipalTarget.zone}
            </h4>
          </div>
          <span className="badge success" style={{ flexShrink: 0 }}>
            Routed
          </span>
        </div>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))",
            gap: "14px",
          }}
        >
          <JurisdictionField label="Matched ward" value={complaint.ward} />
          <JurisdictionField
            label="GCC zone"
            value={municipalTarget.zone}
          />
          <JurisdictionField
            label="Concerned department"
            value={complaint.departmentName}
          />
          <JurisdictionField
            label="Coordinates"
            value={`${complaint.latitude.toFixed(5)}, ${complaint.longitude.toFixed(5)}`}
          />
          <JurisdictionField label="Match method" value={matchStatus} />
          <JurisdictionField
            label="Routing desk"
            value={municipalTarget.to}
          />
        </div>

        <div
          style={{
            display: "flex",
            gap: "10px",
            flexWrap: "wrap",
            alignItems: "center",
          }}
        >
          <a className="btn primary" href={municipalTarget.publicContact.phoneHref}>
            Call GCC {municipalTarget.publicContact.phoneLabel}
          </a>
          <a
            className="btn secondary"
            href={getWhatsappComplaintUrl(complaint)}
            target="_blank"
            rel="noreferrer"
          >
            WhatsApp {municipalTarget.publicContact.whatsappLabel}
          </a>
          <a
            className="btn secondary"
            href={municipalTarget.publicContact.onlineGrievanceUrl}
            target="_blank"
            rel="noreferrer"
          >
            GCC grievance portal
          </a>
        </div>

        <p className="text-muted" style={{ margin: 0, fontSize: "12px" }}>
          Use your reference ID {complaint.id} when calling or messaging the
          Greater Chennai Corporation helpline.
        </p>
      </div>

      <div>
        <h4 style={{ margin: "0 0 14px", fontSize: "16px" }}>
          Notification audit log
        </h4>

        {notificationAudit.length === 0 ? (
          <div
            style={{
              padding: "16px",
              border: "1px dashed var(--border-focus)",
              borderRadius: "var(--radius-md)",
              background: "var(--bg-soft)",
            }}
          >
            <p className="text-muted" style={{ margin: 0, fontSize: "13px" }}>
              No notification events recorded yet.
            </p>
          </div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
            {notificationAudit.map((item) => (
              <div
                key={item.id}
                style={{
                  display: "grid",
                  gridTemplateColumns: "minmax(0, 1fr) auto",
                  gap: "12px",
                  padding: "14px",
                  background: "var(--bg-soft)",
                  border: "1px solid var(--border)",
                  borderRadius: "var(--radius-md)",
                }}
              >
                <div>
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "8px",
                      marginBottom: "6px",
                    }}
                  >
                    <span
                      aria-hidden="true"
                      style={{
                        width: "8px",
                        height: "8px",
                        borderRadius: "50%",
                        background: getAuditTone(item.status),
                        flexShrink: 0,
                      }}
                    />
                    <strong style={{ fontSize: "13px" }}>
                      {formatNotificationEvent(item.event)}
                    </strong>
                  </div>
                  <p
                    className="text-muted"
                    style={{ margin: "0 0 8px", fontSize: "12px" }}
                  >
                    {item.message}
                  </p>
                  <span
                    className="text-muted"
                    style={{ fontSize: "11px", fontFamily: "monospace" }}
                  >
                    {item.recipientRole}: {item.recipient}
                  </span>
                </div>
                <div style={{ textAlign: "right" }}>
                  <span
                    className="badge neutral"
                    style={{
                      display: "inline-flex",
                      marginBottom: "6px",
                      textTransform: "uppercase",
                    }}
                  >
                    {item.status}
                  </span>
                  <div
                    className="text-muted"
                    style={{ fontSize: "11px", whiteSpace: "nowrap" }}
                  >
                    {item.channel} · {item.provider}
                  </div>
                  <div
                    className="text-muted"
                    style={{ fontSize: "11px", whiteSpace: "nowrap" }}
                  >
                    {formatDate(item.at)}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <div>
        <h4 style={{ margin: "0 0 20px", fontSize: "16px" }}>Status updates</h4>
        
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
              Confirm once the municipal team marks the issue resolved.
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
                Verification becomes active once the officer marks the complaint as resolved.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
