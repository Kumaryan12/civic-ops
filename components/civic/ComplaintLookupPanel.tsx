"use client";

import { useMemo, useState } from "react";
import type { Complaint } from "@/types";
import CitizenTrackingPanel from "@/components/CitizenTrackingPanel";

interface ComplaintLookupPanelProps {
  complaints: Complaint[];
  selectedComplaint: Complaint | null;
  onSelectComplaint: (id: string) => void;
  onVerify: () => void;
  onReject: () => void;
}

function getSearchText(complaint: Complaint) {
  return [
    complaint.id,
    complaint.title,
    complaint.issueLabel,
    complaint.description,
    complaint.locationText,
    complaint.ward,
    complaint.departmentName,
    complaint.status,
    complaint.priority,
    complaint.citizenContact,
  ]
    .join(" ")
    .toLowerCase();
}

export default function ComplaintLookupPanel({
  complaints,
  selectedComplaint,
  onSelectComplaint,
  onVerify,
  onReject,
}: ComplaintLookupPanelProps) {
  const [query, setQuery] = useState("");

  const results = useMemo(() => {
    const cleanQuery = query.trim().toLowerCase();

    if (!cleanQuery) {
      return complaints.slice(0, 4);
    }

    return complaints
      .filter((complaint) => getSearchText(complaint).includes(cleanQuery))
      .slice(0, 8);
  }, [complaints, query]);

  return (
    <div className="lookup-panel">
      <div className="lookup-header">
        <div>
          <span className="system-label">Track Complaint</span>
          <h3>Citizen status lookup</h3>
        </div>

        <p>
          Citizens can search using complaint ID, location, issue type, ward, or
          contact number.
        </p>
      </div>

      <div className="lookup-search">
        <input
          className="input"
          value={query}
          placeholder="Search CMP ID, ward, issue, location, or phone"
          onChange={(event) => setQuery(event.currentTarget.value)}
        />
      </div>

      <div className="lookup-results">
        {results.length === 0 ? (
          <div className="empty-state">
            <strong>No matching complaint found</strong>
            <p>
              Try searching by complaint ID, location, ward, issue type, or
              contact number.
            </p>
          </div>
        ) : (
          results.map((complaint) => (
            <button
              className={`lookup-result ${
                selectedComplaint?.id === complaint.id ? "active" : ""
              }`}
              key={complaint.id}
              type="button"
              onClick={() => onSelectComplaint(complaint.id)}
            >
              <div>
                <strong>{complaint.issueLabel}</strong>
                <span>
                  {complaint.id} · {complaint.ward} · {complaint.status}
                </span>
              </div>

              <span className={`badge ${complaint.priority.toLowerCase()}`}>
                {complaint.priority}
              </span>
            </button>
          ))
        )}
      </div>

      <div className="lookup-tracking-card">
        <CitizenTrackingPanel
          complaint={selectedComplaint}
          onVerify={onVerify}
          onReject={onReject}
        />
      </div>
    </div>
  );
}