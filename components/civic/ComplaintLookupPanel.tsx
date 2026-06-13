// components/civic/ComplaintLookupPanel.tsx (or matching path)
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
    <div style={{ display: "flex", flexDirection: "column", gap: "24px", height: "100%" }}>
      {/* Search Header Area */}
      <div className="card" style={{ padding: "20px" }}>
        <h3 style={{ margin: "0 0 16px", fontSize: "18px" }}>Track Status</h3>
        
        <div style={{ position: "relative" }}>
          <svg 
            width="18" 
            height="18" 
            viewBox="0 0 24 24" 
            fill="none" 
            stroke="var(--muted)" 
            strokeWidth="2" 
            strokeLinecap="round" 
            strokeLinejoin="round"
            style={{ position: "absolute", left: "14px", top: "50%", transform: "translateY(-50%)" }}
          >
            <circle cx="11" cy="11" r="8" />
            <line x1="21" y1="21" x2="16.65" y2="16.65" />
          </svg>
          <input
            className="input"
            value={query}
            placeholder="Enter Complaint ID, phone number, or ward..."
            onChange={(event) => setQuery(event.currentTarget.value)}
            style={{ paddingLeft: "42px", fontSize: "14px" }}
          />
        </div>

        {/* Results List */}
        <div style={{ marginTop: "16px", display: "flex", flexDirection: "column", gap: "8px" }}>
          {results.length === 0 ? (
            <div 
              style={{ 
                border: "1px dashed var(--border-focus)", 
                borderRadius: "var(--radius-sm)", 
                padding: "32px 16px", 
                textAlign: "center" 
              }}
            >
              <strong style={{ fontSize: "13px", color: "var(--text)" }}>No matching records</strong>
              <p className="text-muted" style={{ margin: "4px 0 0", fontSize: "12px" }}>
                Double check the reference ID or contact details.
              </p>
            </div>
          ) : (
            results.map((complaint) => {
              const isActive = selectedComplaint?.id === complaint.id;
              
              // Clean up the status display ("IN_PROGRESS" -> "In Progress")
              const displayStatus = complaint.status
                .replace(/_/g, " ")
                .toLowerCase()
                .replace(/\b\w/g, (char) => char.toUpperCase());

              return (
                <button
                  key={complaint.id}
                  type="button"
                  onClick={() => onSelectComplaint(complaint.id)}
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    width: "100%",
                    padding: "12px 16px",
                    background: isActive ? "var(--card-hover)" : "var(--bg-soft)",
                    border: `1px solid ${isActive ? "var(--brand)" : "var(--border)"}`,
                    borderRadius: "var(--radius-sm)",
                    textAlign: "left",
                    transition: "all 0.15s ease",
                    cursor: "pointer"
                  }}
                >
                  <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
                    <strong style={{ fontSize: "14px", color: isActive ? "var(--brand)" : "var(--text)" }}>
                      {complaint.issueLabel}
                    </strong>
                    <span className="text-muted" style={{ fontSize: "12px", display: "flex", alignItems: "center", gap: "6px" }}>
                      <span style={{ fontFamily: "monospace", letterSpacing: "0.02em" }}>{complaint.id}</span>
                      <span>&bull;</span>
                      <span>{complaint.ward}</span>
                      <span>&bull;</span>
                      <span style={{ color: "var(--text)", fontWeight: 500 }}>{displayStatus}</span>
                    </span>
                  </div>

                  <span className={`badge ${complaint.priority.toLowerCase()}`} style={{ flexShrink: 0 }}>
                    {complaint.priority}
                  </span>
                </button>
              );
            })
          )}
        </div>
      </div>

      {/* Selected Tracking View */}
      <div style={{ flexGrow: 1 }}>
        <CitizenTrackingPanel
          complaint={selectedComplaint}
          onVerify={onVerify}
          onReject={onReject}
        />
      </div>
    </div>
  );
}