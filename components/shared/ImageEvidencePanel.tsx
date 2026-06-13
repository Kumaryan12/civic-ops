// components/shared/ImageEvidencePanel.tsx
import React from "react";
import type { Complaint } from "@/types";

interface ImageEvidencePanelProps {
  complaint: Complaint | null;
  title?: string;
}

export default function ImageEvidencePanel({
  complaint,
  title = "Evidence Media",
}: ImageEvidencePanelProps) {
  // Premium Empty State
  if (!complaint?.imageUrl) {
    return (
      <div 
        className="card" 
        style={{ 
          borderStyle: "dashed", 
          borderColor: "var(--border-focus)", 
          textAlign: "center", 
          padding: "48px 24px",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          height: "100%"
        }}
      >
        <svg 
          width="28" 
          height="28" 
          viewBox="0 0 24 24" 
          fill="none" 
          stroke="var(--border-focus)" 
          strokeWidth="1.5" 
          strokeLinecap="round" 
          strokeLinejoin="round"
          style={{ marginBottom: "12px" }}
        >
          <rect x="3" y="3" width="18" height="18" rx="2" ry="2" />
          <circle cx="8.5" cy="8.5" r="1.5" />
          <polyline points="21 15 16 10 5 21" />
        </svg>
        <strong style={{ fontSize: "14px", color: "var(--text)" }}>No Media Attached</strong>
        <p className="text-muted" style={{ margin: "4px 0 0", fontSize: "13px" }}>
          Citizen did not upload image evidence for this complaint.
        </p>
      </div>
    );
  }

  return (
    <div className="card" style={{ display: "flex", flexDirection: "column", height: "100%" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "16px" }}>
        <div>
          <h3 style={{ margin: "0 0 4px", fontSize: "16px" }}>{title}</h3>
          <p className="text-muted" style={{ margin: 0, fontSize: "12px", textTransform: "uppercase", letterSpacing: "0.05em" }}>
            Citizen Upload
          </p>
        </div>

        <span className="badge success" style={{ display: "flex", alignItems: "center", gap: "4px" }}>
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="20 6 9 17 4 12" />
          </svg>
          Attached
        </span>
      </div>

      <div 
        style={{ 
          borderRadius: "var(--radius-md)", 
          border: "1px solid var(--border)", 
          overflow: "hidden",
          backgroundColor: "#000",
          flexGrow: 1,
          display: "flex",
          alignItems: "center"
        }}
      >
        <img
          src={complaint.imageUrl}
          alt={`Evidence for ${complaint.issueLabel}`}
          style={{
            display: "block",
            width: "100%",
            maxHeight: "340px",
            objectFit: "contain", // contain is safer for arbitrary aspect ratios in an ops view
          }}
        />
      </div>

      {complaint.imageHint && (
        <div 
          style={{ 
            marginTop: "16px", 
            padding: "12px", 
            background: "var(--bg-soft)", 
            borderRadius: "var(--radius-sm)", 
            border: "1px solid var(--border)",
            display: "flex",
            alignItems: "flex-start",
            gap: "10px"
          }}
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--brand)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0, marginTop: "2px" }}>
            <circle cx="12" cy="12" r="10" />
            <line x1="12" y1="16" x2="12" y2="12" />
            <line x1="12" y1="8" x2="12.01" y2="8" />
          </svg>
          <p className="text-muted" style={{ margin: 0, fontSize: "13px", lineHeight: "1.5" }}>
            <strong style={{ color: "var(--text)", fontWeight: 600 }}>Note:</strong> {complaint.imageHint}
          </p>
        </div>
      )}
    </div>
  );
}