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
    <section className="grid">
      <div className="grid three">
        <MetricCard label="Total" value={report.totalComplaints} />
        <MetricCard label="Pending" value={report.pendingComplaints} />
        <MetricCard label="SLA" value={`${report.slaComplianceRate}%`} />
      </div>

      <div className="card real-card">
        <div className="filter-header">
          <div>
            <span className="system-label">Queue</span>
            <h2>Complaints</h2>
          </div>

          <button className="btn secondary" onClick={clearFilters}>
            Clear
          </button>
        </div>

        <div className="admin-filters">
          <div className="field">
            <label htmlFor="adminSearch">Search</label>
            <input
              id="adminSearch"
              className="input"
              value={searchQuery}
              placeholder="ID, issue, ward, department"
              onChange={(event) => setSearchQuery(event.currentTarget.value)}
            />
          </div>

          <div className="field">
            <label htmlFor="priorityFilter">Priority</label>
            <select
              id="priorityFilter"
              className="select"
              value={priorityFilter}
              onChange={(event) =>
                setPriorityFilter(event.currentTarget.value as PriorityFilter)
              }
            >
              <option value="all">All</option>
              <option value="Low">Low</option>
              <option value="Medium">Medium</option>
              <option value="High">High</option>
              <option value="Critical">Critical</option>
            </select>
          </div>

          <div className="field">
            <label htmlFor="statusFilter">Status</label>
            <select
              id="statusFilter"
              className="select"
              value={statusFilter}
              onChange={(event) =>
                setStatusFilter(event.currentTarget.value as StatusFilter)
              }
            >
              <option value="all">All</option>
              {statuses.map((status) => (
                <option key={status} value={status}>
                  {status}
                </option>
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
              <option value="all">All</option>
              {departments.map((department) => (
                <option key={department} value={department}>
                  {department}
                </option>
              ))}
            </select>
          </div>

          <div className="field">
            <label htmlFor="slaFilter">SLA</label>
            <select
              id="slaFilter"
              className="select"
              value={slaFilter}
              onChange={(event) =>
                setSlaFilter(event.currentTarget.value as SlaFilter)
              }
            >
              <option value="all">All</option>
              <option value="safe">Safe</option>
              <option value="at_risk">At risk</option>
              <option value="breached">Breached</option>
              <option value="completed">Completed</option>
            </select>
          </div>
        </div>

        <p className="small">
          Showing {filteredComplaints.length} of {complaints.length}
        </p>
      </div>

      <div className="grid two">
        <div className="card real-card">
          <ComplaintTable
            complaints={filteredComplaints}
            onSelectComplaint={onSelectComplaint}
            emptyMessage="No complaints match the current filters."
          />
        </div>

        {selectedComplaint && (
          <div className="card real-card">
            <div className="section-head">
              <div>
                <span className="system-label">Selected</span>
                <h2>{selectedComplaint.issueLabel}</h2>
              </div>

              <span className={`badge ${toneClass(selectedComplaint.priority)}`}>
                {selectedComplaint.priority}
              </span>
            </div>

            {lastCreatedId === selectedComplaint.id && (
              <span className="badge success">New</span>
            )}

            <p>{selectedComplaint.description}</p>

            <ImageEvidencePanel complaint={selectedComplaint} />

            <div className="badge-row">
              <span className="badge neutral">
                {selectedComplaint.departmentName}
              </span>
              <span className="badge neutral">{selectedComplaint.ward}</span>
              <span className="badge neutral">
                Similar: {selectedComplaint.duplicateCount}
              </span>
            </div>

            <StatusFlow currentStatus={selectedComplaint.status} />

            <p className="small">
              SLA: {formatDate(selectedComplaint.slaDeadline)} · Escalation:{" "}
              {selectedComplaint.escalationLevel}
              {selectedComplaint.escalatedTo
                ? ` · ${selectedComplaint.escalatedTo}`
                : ""}
            </p>

            <div className="hero-actions">
              <button
                className="btn"
                onClick={() => onProgressComplaint(selectedComplaint.id)}
              >
                Next status
              </button>

              <button
                className="btn secondary"
                onClick={() => onEscalateComplaint(selectedComplaint.id)}
              >
                Escalate
              </button>
            </div>

            <div className="section-spacer">
              <CitizenTrackingPanel
                complaint={selectedComplaint}
                onVerify={() => onVerifyComplaint(selectedComplaint.id)}
                onReject={() => onRejectComplaint(selectedComplaint.id)}
              />
            </div>

            <div className="section-spacer">
              <AgentTracePanel complaint={selectedComplaint} />
            </div>
          </div>
        )}
      </div>
    </section>
  );
}