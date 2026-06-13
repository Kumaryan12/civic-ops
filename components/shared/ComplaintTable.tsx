// components/shared/ComplaintTable.tsx
import React from "react";
import type { Complaint } from "@/types";
import { toneClass } from "@/lib/utils/formatters";
import { getSlaBadge } from "@/lib/utils/dashboardUtils";

interface ComplaintTableProps {
  complaints: Complaint[];
  onSelectComplaint: (id: string) => void;
  emptyMessage?: string;
}

export default function ComplaintTable({
  complaints,
  onSelectComplaint,
  emptyMessage = "No complaints available.",
}: ComplaintTableProps) {
  // Premium Dashboard Empty State
  if (complaints.length === 0) {
    return (
      <div 
        className="card" 
        style={{ 
          textAlign: "center", 
          padding: "48px 24px", 
          marginTop: "16px",
          borderStyle: "dashed",
          borderColor: "var(--border-focus)"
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
          style={{ margin: "0 auto 12px" }}
        >
          <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
          <polyline points="17 8 12 3 7 8" />
          <line x1="12" y1="3" x2="12" y2="15" />
        </svg>
        <strong style={{ display: "block", fontSize: "15px", color: "var(--text)" }}>
          Queue Empty
        </strong>
        <p className="text-muted" style={{ margin: "6px 0 0", fontSize: "13px" }}>
          {emptyMessage}
        </p>
      </div>
    );
  }

  return (
    <div style={{ overflowX: "auto" }}>
      <table className="complaint-table">
        <thead>
          <tr>
            <th>Issue / Reference ID</th>
            <th>Ward</th>
            <th>Department</th>
            <th>Priority</th>
            <th>SLA Status</th>
            <th>Current Stage</th>
          </tr>
        </thead>

        <tbody>
          {complaints.map((complaint) => {
            const sla = getSlaBadge(complaint);

            // Normalize status (e.g., "IN_PROGRESS" -> "In Progress")
            const displayStatus = complaint.status
              .replace(/_/g, " ")
              .toLowerCase()
              .replace(/\b\w/g, (char) => char.toUpperCase());

            return (
              <tr
                key={complaint.id}
                className="complaint-row"
                onClick={() => onSelectComplaint(complaint.id)}
                style={{ cursor: "pointer" }}
              >
                <td style={{ verticalAlign: "middle" }}>
                  <strong style={{ display: "block", fontSize: "14px", marginBottom: "4px" }}>
                    {complaint.issueLabel}
                  </strong>
                  <span 
                    className="text-muted" 
                    style={{ fontSize: "11px", fontFamily: "ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace", letterSpacing: "0.05em" }}
                  >
                    {complaint.id}
                  </span>
                </td>

                <td style={{ verticalAlign: "middle", fontSize: "13px" }} className="text-muted">
                  {complaint.ward}
                </td>

                <td style={{ verticalAlign: "middle", fontSize: "13px" }} className="text-muted">
                  {complaint.departmentName}
                </td>

                <td style={{ verticalAlign: "middle" }}>
                  <span className={`badge ${toneClass(complaint.priority)}`}>
                    {complaint.priority}
                  </span>
                </td>

                <td style={{ verticalAlign: "middle" }}>
                  <span className={`badge ${sla.tone}`}>{sla.label}</span>
                </td>

                <td style={{ verticalAlign: "middle" }}>
                  <span className="status-pill" style={{ letterSpacing: "0.02em" }}>
                    {displayStatus}
                  </span>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}