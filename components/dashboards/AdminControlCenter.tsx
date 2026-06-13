// components/dashboards/AdminControlCenter.tsx (or matching path)
"use client";

import { useMemo, useState } from "react";
import type {
  Complaint,
  ComplaintStatus,
  Priority,
  TransparencyReport,
} from "@/types";
import { getSlaState } from "@/lib/agents";
import { formatDate, toneClass } from "@/lib/utils/formatters";
import CitizenTrackingPanel from "@/components/CitizenTrackingPanel";
import ImageEvidencePanel from "@/components/shared/ImageEvidencePanel";
import AgentTracePanel from "@/components/shared/AgentTracePanel";
import MetricCard from "@/components/shared/MetricCard";
import StatusFlow from "@/components/shared/StatusFlow";
import ComplaintTable from "@/components/shared/ComplaintTable";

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

type PriorityFilter = "all" | Priority;
type StatusFilter = "all" | ComplaintStatus;
type SlaFilter = "all" | "safe" | "at_risk" | "breached" | "completed";

function getSearchText(complaint: Complaint) {
  return [
    complaint.id,
    complaint.title,
    complaint.issueLabel,
    complaint.description,
    complaint.locationText,
    complaint.ward,
    complaint.municipality,
    complaint.departmentName,
    complaint.priority,
    complaint.status,
    complaint.clusterId,
  ]
    .join(" ")
    .toLowerCase();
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
  const [searchQuery, setSearchQuery] = useState("");
  const [priorityFilter, setPriorityFilter] = useState<PriorityFilter>("all");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [departmentFilter, setDepartmentFilter] = useState("all");
  const [slaFilter, setSlaFilter] = useState<SlaFilter>("all");

  const departments = useMemo(
    () =>
      Array.from(new Set(complaints.map((item) => item.departmentName))).sort(),
    [complaints]
  );

  const statuses = useMemo(
    () => Array.from(new Set(complaints.map((item) => item.status))),
    [complaints]
  );

  const filteredComplaints = useMemo(() => {
    const cleanQuery = searchQuery.trim().toLowerCase();

    return complaints.filter((complaint) => {
      return (
        (cleanQuery.length === 0 ||
          getSearchText(complaint).includes(cleanQuery)) &&
        (priorityFilter === "all" || complaint.priority === priorityFilter) &&
        (statusFilter === "all" || complaint.status === statusFilter) &&
        (departmentFilter === "all" ||
          complaint.departmentName === departmentFilter) &&
        (slaFilter === "all" || getSlaState(complaint) === slaFilter)
      );
    });
  }, [
    complaints,
    searchQuery,
    priorityFilter,
    statusFilter,
    departmentFilter,
    slaFilter,
  ]);

  const clearFilters = () => {
    setSearchQuery("");
    setPriorityFilter("all");
    setStatusFilter("all");
    setDepartmentFilter("all");
    setSlaFilter("all");
  };

  return (
    <section style={{ display: "flex", flexDirection: "column", gap: "24px" }}>
      {/* Top Metrics Row */}
      <div className="grid three">
        <MetricCard 
          label="Total Volume" 
          value={report.totalComplaints} 
          variant="brand" 
        />
        <MetricCard 
          label="Pending Action" 
          value={report.pendingComplaints} 
          variant="warning" 
        />
        <MetricCard 
          label="System SLA Compliance" 
          value={`${report.slaComplianceRate}%`} 
          variant={report.slaComplianceRate >= 90 ? "success" : "critical"} 
        />
      </div>

      {/* Filter Command Bar */}
      <div className="card" style={{ padding: "20px" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", marginBottom: "16px" }}>
          <div>
            <h2 style={{ margin: 0, fontSize: "18px" }}>Operations Queue</h2>
            <p className="text-muted" style={{ margin: "4px 0 0", fontSize: "13px" }}>
              Showing {filteredComplaints.length} of {complaints.length} records
            </p>
          </div>
          
          <button 
            className="btn secondary" 
            onClick={clearFilters}
            style={{ fontSize: "12px", padding: "6px 12px", height: "fit-content" }}
          >
            Clear Filters
          </button>
        </div>

        <div className="admin-filters">
          <div className="field">
            <label htmlFor="adminSearch">Global Search</label>
            <div style={{ position: "relative" }}>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="var(--muted)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ position: "absolute", left: "12px", top: "50%", transform: "translateY(-50%)" }}>
                <circle cx="11" cy="11" r="8" /><line x1="21" y1="21" x2="16.65" y2="16.65" />
              </svg>
              <input
                id="adminSearch"
                className="input"
                value={searchQuery}
                placeholder="ID, ward, keyword..."
                onChange={(event) => setSearchQuery(event.currentTarget.value)}
                style={{ paddingLeft: "34px" }}
              />
            </div>
          </div>

          <div className="field">
            <label htmlFor="priorityFilter">Priority</label>
            <select
              id="priorityFilter"
              className="select"
              value={priorityFilter}
              onChange={(event) => setPriorityFilter(event.currentTarget.value as PriorityFilter)}
            >
              <option value="all">All Priorities</option>
              <option value="Low">Low</option>
              <option value="Medium">Medium</option>
              <option value="High">High</option>
              <option value="Critical">Critical</option>
            </select>
          </div>

          <div className="field">
            <label htmlFor="statusFilter">Current Stage</label>
            <select
              id="statusFilter"
              className="select"
              value={statusFilter}
              onChange={(event) => setStatusFilter(event.currentTarget.value as StatusFilter)}
            >
              <option value="all">All Stages</option>
              {statuses.map((status) => (
                <option key={status} value={status}>{status.replace(/_/g, " ")}</option>
              ))}
            </select>
          </div>

          <div className="field">
            <label htmlFor="departmentFilter">Department</label>
            <select
              id="departmentFilter"
              className="select"
              value={departmentFilter}
              onChange={(event) => setDepartmentFilter(event.currentTarget.value)}
            >
              <option value="all">All Departments</option>
              {departments.map((department) => (
                <option key={department} value={department}>{department}</option>
              ))}
            </select>
          </div>

          <div className="field">
            <label htmlFor="slaFilter">SLA Health</label>
            <select
              id="slaFilter"
              className="select"
              value={slaFilter}
              onChange={(event) => setSlaFilter(event.currentTarget.value as SlaFilter)}
            >
              <option value="all">All SLA States</option>
              <option value="safe">Safe</option>
              <option value="at_risk">At Risk</option>
              <option value="breached">Breached</option>
              <option value="completed">Completed</option>
            </select>
          </div>
        </div>
      </div>

      {/* Main Workspace: Table & Detail Panel */}
      <div style={{ display: "grid", gridTemplateColumns: selectedComplaint ? "minmax(0, 1.2fr) minmax(0, 1fr)" : "1fr", gap: "24px", alignItems: "start" }}>
        
        {/* Left: Queue Table */}
        <div className="card" style={{ padding: "0" }}>
          <ComplaintTable
            complaints={filteredComplaints}
            onSelectComplaint={onSelectComplaint}
            emptyMessage="No complaints match the current operational filters."
          />
        </div>

        {/* Right: Selected Detail Panel */}
        {selectedComplaint && (
          <div className="card" style={{ display: "flex", flexDirection: "column", gap: "24px", position: "sticky", top: "24px", maxHeight: "calc(100vh - 48px)", overflowY: "auto" }}>
            
            {/* Header & Badges */}
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
              <div>
                <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "6px" }}>
                  <span className="text-muted" style={{ fontSize: "11px", fontWeight: 700, fontFamily: "monospace", letterSpacing: "0.05em" }}>
                    {selectedComplaint.id}
                  </span>
                  {lastCreatedId === selectedComplaint.id && (
                    <span className="badge success" style={{ fontSize: "9px", padding: "2px 6px" }}>NEW</span>
                  )}
                </div>
                <h2 style={{ margin: "0 0 8px", fontSize: "20px" }}>{selectedComplaint.issueLabel}</h2>
                <span className={`badge ${toneClass(selectedComplaint.priority)}`}>
                  {selectedComplaint.priority} Priority
                </span>
              </div>
            </div>

            {/* Quick Actions (Moved to top for ops efficiency) */}
            <div style={{ display: "flex", gap: "12px", padding: "16px", background: "var(--bg-soft)", borderRadius: "var(--radius-md)", border: "1px solid var(--border)" }}>
              <button className="btn primary" onClick={() => onProgressComplaint(selectedComplaint.id)} style={{ flex: 1 }}>
                Advance Pipeline Status
              </button>
              <button className="btn secondary" onClick={() => onEscalateComplaint(selectedComplaint.id)} style={{ color: "var(--critical)", borderColor: "rgba(225, 29, 72, 0.3)" }}>
                Escalate Exception
              </button>
            </div>

            {/* Description */}
            <div>
              <span className="text-muted" style={{ display: "block", fontSize: "11px", textTransform: "uppercase", letterSpacing: "0.05em", marginBottom: "6px" }}>Report Details</span>
              <p style={{ margin: 0, fontSize: "14px", lineHeight: "1.6", color: "var(--text)" }}>{selectedComplaint.description}</p>
            </div>

            {/* Metadata Grid */}
            <div style={{ display: "grid", gridTemplateColumns: "repeat(2, 1fr)", gap: "16px" }}>
              <div style={{ padding: "12px", background: "var(--bg-soft)", borderRadius: "var(--radius-sm)", border: "1px solid var(--border)" }}>
                <span className="text-muted" style={{ display: "block", fontSize: "11px", textTransform: "uppercase", letterSpacing: "0.05em", marginBottom: "4px" }}>Department</span>
                <strong style={{ fontSize: "13px" }}>{selectedComplaint.departmentName}</strong>
              </div>
              <div style={{ padding: "12px", background: "var(--bg-soft)", borderRadius: "var(--radius-sm)", border: "1px solid var(--border)" }}>
                <span className="text-muted" style={{ display: "block", fontSize: "11px", textTransform: "uppercase", letterSpacing: "0.05em", marginBottom: "4px" }}>Ward Location</span>
                <strong style={{ fontSize: "13px" }}>{selectedComplaint.ward}</strong>
              </div>
              <div style={{ padding: "12px", background: "var(--bg-soft)", borderRadius: "var(--radius-sm)", border: "1px solid var(--border)" }}>
                <span className="text-muted" style={{ display: "block", fontSize: "11px", textTransform: "uppercase", letterSpacing: "0.05em", marginBottom: "4px" }}>SLA Deadline</span>
                <strong style={{ fontSize: "13px" }}>{formatDate(selectedComplaint.slaDeadline)}</strong>
              </div>
              <div style={{ padding: "12px", background: "var(--bg-soft)", borderRadius: "var(--radius-sm)", border: "1px solid var(--border)" }}>
                <span className="text-muted" style={{ display: "block", fontSize: "11px", textTransform: "uppercase", letterSpacing: "0.05em", marginBottom: "4px" }}>Cluster / Duplicates</span>
                <strong style={{ fontSize: "13px" }}>{selectedComplaint.duplicateCount} linked reports</strong>
              </div>
            </div>

            {selectedComplaint.escalationLevel > 0 && (
              <div style={{ display: "flex", alignItems: "center", gap: "8px", padding: "12px", background: "rgba(225, 29, 72, 0.05)", border: "1px solid rgba(225, 29, 72, 0.2)", borderRadius: "var(--radius-sm)" }}>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--critical)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>
                <span style={{ fontSize: "13px", color: "var(--critical)", fontWeight: 600 }}>
                  Escalation Level: {selectedComplaint.escalationLevel} {selectedComplaint.escalatedTo ? `(Assigned to ${selectedComplaint.escalatedTo})` : ""}
                </span>
              </div>
            )}

            <div style={{ height: "1px", background: "var(--border)" }} />

            {/* Pipeline Flow */}
            <div>
              <span className="text-muted" style={{ display: "block", fontSize: "11px", textTransform: "uppercase", letterSpacing: "0.05em", marginBottom: "12px" }}>Pipeline State</span>
              <StatusFlow currentStatus={selectedComplaint.status} />
            </div>

            {/* Evidence Sub-Panel */}
            <div style={{ border: "1px solid var(--border)", borderRadius: "var(--radius-md)", overflow: "hidden" }}>
              <ImageEvidencePanel complaint={selectedComplaint} />
            </div>

            {/* Simulated Citizen View (Wrapped in a distinct section) */}
            <div style={{ border: "1px solid var(--brand)", borderRadius: "var(--radius-md)", overflow: "hidden", marginTop: "12px" }}>
              <div style={{ background: "rgba(14, 165, 233, 0.1)", padding: "8px 16px", borderBottom: "1px solid rgba(14, 165, 233, 0.2)" }}>
                <strong style={{ fontSize: "11px", color: "var(--brand)", textTransform: "uppercase", letterSpacing: "0.05em" }}>Simulation: Citizen Portal Verification</strong>
              </div>
              <div style={{ padding: "16px", background: "var(--bg-soft)" }}>
                <CitizenTrackingPanel
                  complaint={selectedComplaint}
                  onVerify={() => onVerifyComplaint(selectedComplaint.id)}
                  onReject={() => onRejectComplaint(selectedComplaint.id)}
                />
              </div>
            </div>

            {/* Agent Trace Logs */}
            <div style={{ marginTop: "12px" }}>
              <AgentTracePanel complaint={selectedComplaint} />
            </div>
            
          </div>
        )}
      </div>
    </section>
  );
}