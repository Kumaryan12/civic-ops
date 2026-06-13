"use client";

import { useMemo, useState } from "react";
import type { Complaint, Priority, TransparencyReport } from "@/types";
import { getHoursUntilDeadline, getSlaState } from "@/lib/agents";
import { formatDate, toneClass } from "@/lib/utils/formatters";
import AgentTracePanel from "@/components/shared/AgentTracePanel";
import CollapsibleSection from "@/components/shared/CollapsibleSection";
import ImageEvidencePanel from "@/components/shared/ImageEvidencePanel";
import StatusFlow from "@/components/shared/StatusFlow";
import { getOfficerForComplaint } from "@/lib/officers";

interface AdminControlCenterProps {
  complaints: Complaint[];
  selectedComplaint: Complaint | null;
  report: TransparencyReport;
  lastCreatedId: string | null;
  onSelectComplaint: (id: string) => void;
  onProgressComplaint: (id: string) => void;
  onEscalateComplaint: (id: string) => void;
  onVerifyComplaint: (id: string) => void;
  onRejectComplaint: (id: string) => void;
}

type QueueFilter = "all" | "urgent" | "sla" | "resolved";

function isResolved(complaint: Complaint) {
  return ["Resolved", "Citizen Verified", "Closed"].includes(complaint.status);
}

function priorityWeight(priority: Priority) {
  return {
    Critical: 4,
    High: 3,
    Medium: 2,
    Low: 1,
  }[priority];
}

function getSearchText(complaint: Complaint) {
  return [
    complaint.id,
    complaint.title,
    complaint.issueLabel,
    complaint.description,
    complaint.ward,
    complaint.departmentName,
    complaint.priority,
    complaint.status,
    complaint.clusterId,
    complaint.citizenContact,
  ]
    .join(" ")
    .toLowerCase();
}

function getSlaLabel(complaint: Complaint) {
  const state = getSlaState(complaint);
  const hours = getHoursUntilDeadline(complaint);

  if (state === "completed") return "Completed";
  if (state === "breached") return `Breached by ${Math.abs(hours)}h`;
  if (state === "at_risk") return `${hours}h left`;
  return `${hours}h left`;
}

function getSlaTone(complaint: Complaint) {
  const state = getSlaState(complaint);

  if (state === "completed") return "success";
  if (state === "breached") return "critical";
  if (state === "at_risk") return "warning";
  return "neutral";
}

function SummaryTile({
  label,
  value,
  tone = "neutral",
}: {
  label: string;
  value: string | number;
  tone?: "neutral" | "success" | "warning" | "critical";
}) {
  return (
    <div
      style={{
        padding: "18px",
        background: "var(--card)",
        border: "1px solid var(--border)",
        borderRadius: "var(--radius-md)",
      }}
    >
      <span
        className="text-muted"
        style={{
          display: "block",
          fontSize: "11px",
          fontWeight: 700,
          textTransform: "uppercase",
          letterSpacing: "0.05em",
          marginBottom: "8px",
        }}
      >
        {label}
      </span>
      <strong
        style={{
          fontSize: "26px",
          lineHeight: 1,
          color:
            tone === "success"
              ? "var(--success)"
              : tone === "warning"
              ? "var(--warning)"
              : tone === "critical"
              ? "var(--critical)"
              : "var(--text)",
        }}
      >
        {value}
      </strong>
    </div>
  );
}

function DetailField({ label, value }: { label: string; value: string | number }) {
  return (
    <div
      style={{
        padding: "12px",
        background: "var(--bg-soft)",
        border: "1px solid var(--border)",
        borderRadius: "var(--radius-sm)",
      }}
    >
      <span
        className="text-muted"
        style={{
          display: "block",
          fontSize: "11px",
          textTransform: "uppercase",
          letterSpacing: "0.05em",
          marginBottom: "5px",
        }}
      >
        {label}
      </span>
      <strong style={{ fontSize: "13px" }}>{value}</strong>
    </div>
  );
}

function getAiRecommendation(complaint: Complaint) {
  const llmTrace = complaint.agentTrace.find((trace) =>
    trace.agent.toLowerCase().includes("llm")
  );
  const locationTrace = complaint.agentTrace.find(
    (trace) => trace.agent === "Location Intelligence Agent"
  );

  return {
    classification: `AI classified this as ${complaint.issueLabel}.`,
    department: `Suggested department: ${complaint.departmentName}.`,
    sla: `SLA assigned: ${complaint.slaHours}h, ${getSlaLabel(complaint).toLowerCase()}.`,
    risk:
      complaint.urgencySignals.length > 0
        ? `Escalation risk: ${complaint.urgencySignals.join(", ")}.`
        : "Escalation risk: standard monitoring.",
    detail:
      llmTrace?.decision ??
      locationTrace?.decision ??
      "Deterministic workflow completed routing and SLA assignment.",
  };
}

export default function AdminControlCenter({
  complaints,
  selectedComplaint,
  report,
  lastCreatedId,
  onSelectComplaint,
  onProgressComplaint,
  onEscalateComplaint,
  onVerifyComplaint,
  onRejectComplaint,
}: AdminControlCenterProps) {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<QueueFilter>("all");

  const filteredComplaints = useMemo(() => {
    const cleanQuery = query.trim().toLowerCase();

    return complaints
      .filter((complaint) => {
        const slaState = getSlaState(complaint);
        const matchesQuery =
          cleanQuery.length === 0 || getSearchText(complaint).includes(cleanQuery);

        if (!matchesQuery) return false;
        if (filter === "urgent") {
          return complaint.priority === "Critical" || complaint.priority === "High";
        }
        if (filter === "sla") {
          return slaState === "breached" || slaState === "at_risk";
        }
        if (filter === "resolved") {
          return isResolved(complaint);
        }

        return true;
      })
      .sort((a, b) => {
        const priorityDiff = priorityWeight(b.priority) - priorityWeight(a.priority);
        if (priorityDiff !== 0) return priorityDiff;
        return new Date(a.slaDeadline).getTime() - new Date(b.slaDeadline).getTime();
      });
  }, [complaints, filter, query]);

  return (
    <section style={{ display: "flex", flexDirection: "column", gap: "24px" }}>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))", gap: "16px" }}>
        <SummaryTile label="Total Complaints" value={report.totalComplaints} />
        <SummaryTile
          label="Pending Action"
          value={report.pendingComplaints}
          tone={report.pendingComplaints > 0 ? "warning" : "success"}
        />
        <SummaryTile
          label="Critical"
          value={report.criticalComplaints}
          tone={report.criticalComplaints > 0 ? "critical" : "success"}
        />
        <SummaryTile
          label="SLA Risk"
          value={complaints.filter((complaint) => {
            const state = getSlaState(complaint);
            return state === "breached" || state === "at_risk";
          }).length}
          tone="warning"
        />
        <SummaryTile
          label="Resolved"
          value={report.resolvedComplaints}
          tone="success"
        />
      </div>

      <div
        className="admin-main-grid"
        style={{
          display: "grid",
          gap: "24px",
          alignItems: "start",
        }}
      >
        <div className="card" style={{ display: "flex", flexDirection: "column", gap: "18px" }}>
          <div>
            <span
              className="text-brand"
              style={{
                display: "block",
                fontSize: "11px",
                fontWeight: 700,
                textTransform: "uppercase",
                letterSpacing: "0.05em",
                marginBottom: "6px",
              }}
            >
              Admin Step 1
            </span>
            <h2 style={{ fontSize: "22px", margin: 0 }}>Review Complaint Queue</h2>
            <p className="text-muted" style={{ margin: "6px 0 0", fontSize: "13px" }}>
              Search, select, and act on citizen reports routed by the agent pipeline.
            </p>
          </div>

          <input
            className="input"
            value={query}
            placeholder="Search by ID, ward, department, status, contact..."
            onChange={(event) => setQuery(event.currentTarget.value)}
          />

          <div style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
            {[
              ["all", "All"],
              ["urgent", "Urgent"],
              ["sla", "SLA Risk"],
              ["resolved", "Resolved"],
            ].map(([value, label]) => (
              <button
                key={value}
                type="button"
                className={`btn ${filter === value ? "primary" : "secondary"}`}
                onClick={() => setFilter(value as QueueFilter)}
                style={{ padding: "7px 10px" }}
              >
                {label}
              </button>
            ))}
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: "10px", maxHeight: "620px", overflowY: "auto" }}>
            {filteredComplaints.length === 0 ? (
              <div
                style={{
                  border: "1px dashed var(--border-focus)",
                  borderRadius: "var(--radius-sm)",
                  padding: "32px 16px",
                  textAlign: "center",
                }}
              >
                <strong>No matching complaints</strong>
                <p className="text-muted" style={{ margin: "6px 0 0", fontSize: "13px" }}>
                  Clear search or change queue filter.
                </p>
              </div>
            ) : (
              filteredComplaints.map((complaint) => {
                const isSelected = selectedComplaint?.id === complaint.id;
                const slaTone = getSlaTone(complaint);

                return (
                  <button
                    key={complaint.id}
                    type="button"
                    onClick={() => onSelectComplaint(complaint.id)}
                    style={{
                      width: "100%",
                      textAlign: "left",
                      padding: "14px",
                      background: isSelected ? "var(--card-hover)" : "var(--bg-soft)",
                      border: `1px solid ${isSelected ? "var(--brand)" : "var(--border)"}`,
                      borderRadius: "var(--radius-sm)",
                      display: "grid",
                      gap: "9px",
                    }}
                  >
                    <div style={{ display: "flex", justifyContent: "space-between", gap: "12px" }}>
                      <strong style={{ color: isSelected ? "var(--brand)" : "var(--text)" }}>
                        {complaint.issueLabel}
                      </strong>
                      <span className={`badge ${toneClass(complaint.priority)}`}>
                        {complaint.priority}
                      </span>
                    </div>

                    <p className="text-muted" style={{ margin: 0, fontSize: "12px", lineHeight: 1.45 }}>
                      {complaint.description}
                    </p>

                    <div style={{ display: "flex", flexWrap: "wrap", gap: "8px", alignItems: "center" }}>
                      <span className="text-muted" style={{ fontFamily: "monospace", fontSize: "11px" }}>
                        {complaint.id}
                      </span>
                      {lastCreatedId === complaint.id && (
                        <span className="badge success">New</span>
                      )}
                      <span className="badge neutral">{complaint.status}</span>
                      <span className={`badge ${slaTone}`}>{getSlaLabel(complaint)}</span>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "24px" }}>
          {!selectedComplaint ? (
            <div
              className="card"
              style={{
                borderStyle: "dashed",
                borderColor: "var(--border-focus)",
                padding: "56px 24px",
                textAlign: "center",
              }}
            >
              <strong>Select a complaint</strong>
              <p className="text-muted" style={{ margin: "6px auto 0", maxWidth: "360px" }}>
                Choose a queue item to inspect routing decisions, SLA state, evidence, and backend actions.
              </p>
            </div>
          ) : (
            (() => {
              const recommendation = getAiRecommendation(selectedComplaint);
              const fieldTeam = getOfficerForComplaint(selectedComplaint);

              return (
            <>
              <div className="card" style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
                <div>
                  <span
                    className="text-brand"
                    style={{
                      display: "block",
                      fontSize: "11px",
                      fontWeight: 700,
                      textTransform: "uppercase",
                      letterSpacing: "0.05em",
                      marginBottom: "6px",
                    }}
                  >
                    Selected case
                  </span>
                  <div style={{ display: "flex", justifyContent: "space-between", gap: "16px", alignItems: "flex-start" }}>
                    <div>
                      <h2 style={{ fontSize: "22px", margin: 0 }}>
                        {selectedComplaint.issueLabel}
                      </h2>
                      <p className="text-muted" style={{ margin: "6px 0 0", fontSize: "13px" }}>
                        {selectedComplaint.id} - {selectedComplaint.ward}
                      </p>
                    </div>
                    <span className={`badge ${toneClass(selectedComplaint.priority)}`}>
                      {selectedComplaint.priority}
                    </span>
                  </div>
                </div>

                <p style={{ margin: 0, color: "var(--soft)", lineHeight: 1.6 }}>
                  {selectedComplaint.description}
                </p>

                <div
                  style={{
                    display: "flex",
                    flexWrap: "wrap",
                    gap: "10px",
                    alignItems: "center",
                  }}
                >
                  <span
                    className={`badge ${
                      selectedComplaint.locationSource === "device"
                        ? "success"
                        : "neutral"
                    }`}
                  >
                    {selectedComplaint.locationSource === "device"
                      ? "GPS location"
                      : "Manual location"}
                  </span>
                  <span className="text-muted" style={{ fontSize: "12px" }}>
                    Coordinates: {selectedComplaint.latitude.toFixed(5)},{" "}
                    {selectedComplaint.longitude.toFixed(5)}
                  </span>
                  {typeof selectedComplaint.locationAccuracy === "number" && (
                    <span className="text-muted" style={{ fontSize: "12px" }}>
                      Accuracy: {Math.round(selectedComplaint.locationAccuracy)}m
                    </span>
                  )}
                  <span className="text-muted" style={{ fontSize: "12px" }}>
                    Jurisdiction: {selectedComplaint.ward}
                  </span>
                </div>

                <div className="grid three">
                  <DetailField label="Department" value={selectedComplaint.departmentName} />
                  <DetailField
                    label="Assigned field team"
                    value={fieldTeam?.name ?? "General field review"}
                  />
                  <DetailField label="Status" value={selectedComplaint.status} />
                  <DetailField label="SLA" value={getSlaLabel(selectedComplaint)} />
                  <DetailField label="Deadline" value={formatDate(selectedComplaint.slaDeadline)} />
                  <DetailField label="Verification" value={selectedComplaint.verificationStatus ?? "pending"} />
                  <DetailField label="Duplicates" value={selectedComplaint.duplicateCount} />
                </div>

                <div
                  style={{
                    padding: "14px",
                    border: "1px solid rgba(14, 165, 233, 0.22)",
                    borderRadius: "var(--radius-md)",
                    background: "rgba(14, 165, 233, 0.06)",
                    display: "grid",
                    gap: "8px",
                  }}
                >
                  <strong style={{ fontSize: "14px" }}>AI Recommendation</strong>
                  <p className="text-muted" style={{ margin: 0, fontSize: "13px", lineHeight: 1.5 }}>
                    {recommendation.classification} {recommendation.department} {recommendation.sla} {recommendation.risk}
                  </p>
                </div>

                {selectedComplaint.escalationLevel > 0 && (
                  <div
                    style={{
                      padding: "12px",
                      background: "var(--critical-muted)",
                      border: "1px solid rgba(225, 29, 72, 0.25)",
                      borderRadius: "var(--radius-sm)",
                      color: "var(--critical)",
                      fontWeight: 700,
                    }}
                  >
                    Escalation level {selectedComplaint.escalationLevel}
                    {selectedComplaint.escalatedTo
                      ? ` - assigned to ${selectedComplaint.escalatedTo}`
                      : ""}
                  </div>
                )}

                <div
                  style={{
                    display: "flex",
                    gap: "10px",
                    flexWrap: "wrap",
                    padding: "14px",
                    background: "var(--bg-soft)",
                    border: "1px solid var(--border)",
                    borderRadius: "var(--radius-md)",
                  }}
                >
                  <button
                    className="btn primary"
                    onClick={() => onProgressComplaint(selectedComplaint.id)}
                  >
                    Assign / Next status
                  </button>
                  <button
                    className="btn secondary"
                    onClick={() => onEscalateComplaint(selectedComplaint.id)}
                    style={{ color: "var(--critical)", borderColor: "rgba(225, 29, 72, 0.3)" }}
                  >
                    Escalate
                  </button>
                  <button
                    className="btn secondary"
                    onClick={() => onVerifyComplaint(selectedComplaint.id)}
                    disabled={!isResolved(selectedComplaint)}
                    style={{ opacity: isResolved(selectedComplaint) ? 1 : 0.55 }}
                  >
                    Citizen verified
                  </button>
                  <button
                    className="btn secondary"
                    onClick={() => onRejectComplaint(selectedComplaint.id)}
                    style={{ color: "var(--warning)", borderColor: "rgba(245, 158, 11, 0.3)" }}
                  >
                    Mark for review
                  </button>
                </div>

                <CollapsibleSection title="Status timeline">
                  <StatusFlow currentStatus={selectedComplaint.status} />
                </CollapsibleSection>
              </div>

              <div className="card" style={{ display: "grid", gap: "16px" }}>
                <span
                  className="text-brand"
                  style={{
                    fontSize: "11px",
                    fontWeight: 700,
                    textTransform: "uppercase",
                    letterSpacing: "0.05em",
                  }}
                >
                  Evidence
                </span>
                <h2 style={{ fontSize: "20px", margin: 0 }}>Citizen evidence</h2>

                <div className="grid three">
                  <DetailField
                    label="AI classified this as"
                    value={recommendation.detail}
                  />
                  <DetailField
                    label="Suggested department"
                    value={selectedComplaint.departmentName}
                  />
                  <DetailField
                    label="Escalation risk"
                    value={selectedComplaint.urgencySignals[0] ?? "Standard monitoring"}
                  />
                </div>

                {selectedComplaint.urgencySignals.length > 0 && (
                  <div style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
                    {selectedComplaint.urgencySignals.map((signal) => (
                      <span key={signal} className="badge warning">
                        {signal}
                      </span>
                    ))}
                  </div>
                )}

                <ImageEvidencePanel complaint={selectedComplaint} />
              </div>

              <CollapsibleSection title="View AI reasoning">
                <AgentTracePanel complaint={selectedComplaint} />
              </CollapsibleSection>
            </>
              );
            })()
          )}
        </div>
      </div>
    </section>
  );
}
