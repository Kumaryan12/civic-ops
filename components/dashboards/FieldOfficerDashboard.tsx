// components/dashboards/FieldOfficerDashboard.tsx
"use client";

import dynamic from "next/dynamic";
import type { Complaint } from "@/types";
import type { FieldOfficerProfile } from "@/lib/officers";
import { ISSUE_LABELS } from "@/lib/data";
import WorkOrderCard from "@/components/civic/WorkOrderCard"; 
import AgentTracePanel from "@/components/shared/AgentTracePanel";
import CollapsibleSection from "@/components/shared/CollapsibleSection";
import { getSlaBadge } from "@/lib/utils/dashboardUtils";
import { toneClass } from "@/lib/utils/formatters";

// Dynamically import the real map for the field view
const RealCityMap = dynamic(() => import("@/components/civic/RealCityMap"), {
  ssr: false,
  loading: () => (
    <div style={{ height: "100%", width: "100%", display: "flex", alignItems: "center", justifyContent: "center", background: "var(--bg-soft)" }}>
      <span className="text-muted" style={{ fontSize: "12px" }}>Loading map...</span>
    </div>
  ),
});

interface FieldOfficerDashboardProps {
  complaints: Complaint[];
  selectedComplaint: Complaint | null;
  officerProfile?: FieldOfficerProfile;
  onSelectComplaint: (id: string) => void;
  onProgressComplaint: (id: string) => void;
  onEscalateComplaint: (id: string) => void;
  onSubmitClosureProof: (
    id: string,
    closureNote: string,
    closureImageUrl?: string
  ) => void;
}

function isFieldActive(complaint: Complaint) {
  return !["Citizen Verified", "Closed"].includes(complaint.status);
}

function getPriorityWeight(complaint: Complaint) {
  const priorityWeight: Record<string, number> = {
    Critical: 4,
    High: 3,
    Medium: 2,
    Low: 1,
  };

  return priorityWeight[complaint.priority] || 0;
}

function sortOfficerQueue(complaints: Complaint[]) {
  return [...complaints]
    .filter(isFieldActive)
    .sort((a, b) => {
      const priorityDiff = getPriorityWeight(b) - getPriorityWeight(a);

      if (priorityDiff !== 0) {
        return priorityDiff;
      }

      return (
        new Date(a.slaDeadline).getTime() -
        new Date(b.slaDeadline).getTime()
      );
    });
}

export default function FieldOfficerDashboard({
  complaints,
  selectedComplaint,
  officerProfile,
  onSelectComplaint,
  onProgressComplaint,
  onEscalateComplaint,
  onSubmitClosureProof,
}: FieldOfficerDashboardProps) {
  const officerQueue = sortOfficerQueue(complaints);

  return (
    <section style={{ display: "flex", flexDirection: "column", gap: "24px" }}>
      {/* Dashboard Header */}
      <div
        className="card"
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "flex-start",
          gap: "20px",
        }}
      >
        <div>
          <h2 style={{ margin: 0, fontSize: "24px" }}>
            {officerProfile ? officerProfile.name : "Active Work Orders"}
          </h2>
          <p className="text-muted" style={{ margin: "6px 0 0", fontSize: "13px" }}>
            {officerProfile
              ? officerProfile.departmentName
              : "Assigned field work orders and closure proof."}
          </p>
        </div>

        {officerProfile && (
          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              justifyContent: "flex-end",
              gap: "8px",
              maxWidth: "480px",
            }}
          >
            {officerProfile.handlesIssueTypes.map((issueType) => (
              <span key={issueType} className="badge neutral">
                {ISSUE_LABELS[issueType]}
              </span>
            ))}
          </div>
        )}
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "minmax(0, 1fr) minmax(0, 1.4fr)", gap: "24px", alignItems: "start" }}>
        
        {/* Left Column: Assigned Work Queue */}
        <div className="card" style={{ padding: "20px", display: "flex", flexDirection: "column", maxHeight: "calc(100vh - 48px)" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px" }}>
            <h3 style={{ margin: 0, fontSize: "16px" }}>Assigned work queue</h3>
            <span className="badge neutral">{officerQueue.length} Active Tasks</span>
          </div>

          <div style={{ overflowY: "auto", display: "flex", flexDirection: "column", gap: "10px", paddingRight: "4px" }}>
            {officerQueue.length === 0 ? (
              <div 
                style={{ 
                  border: "1px dashed var(--border-focus)", 
                  borderRadius: "var(--radius-sm)", 
                  padding: "32px 16px", 
                  textAlign: "center",
                  marginTop: "8px"
                }}
              >
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="var(--success)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ margin: "0 auto 8px" }}>
                  <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/>
                </svg>
                <strong style={{ fontSize: "13px", color: "var(--text)", display: "block" }}>No assigned work</strong>
                <p className="text-muted" style={{ margin: "4px 0 0", fontSize: "12px" }}>
                  {officerProfile
                    ? "No active work orders assigned to this team."
                    : "No active complaints require field action."}
                </p>
              </div>
            ) : (
              officerQueue.map((complaint) => {
                const sla = getSlaBadge(complaint);
                const isSelected = selectedComplaint?.id === complaint.id;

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
                      <div style={{ display: "flex", gap: "6px", flexShrink: 0 }}>
                        <span className={`badge ${toneClass(complaint.priority)}`}>{complaint.priority}</span>
                      </div>
                    </div>

                    <p className="text-muted" style={{ margin: 0, fontSize: "12px", display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", overflow: "hidden" }}>
                      {complaint.description}
                    </p>

                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: "4px" }}>
                      <span className="text-muted" style={{ fontSize: "11px", fontFamily: "monospace" }}>
                        {complaint.id} &bull; {complaint.ward}
                      </span>
                      <span className={`badge ${sla.tone}`} style={{ fontSize: "10px", padding: "2px 8px" }}>
                        {sla.label}
                      </span>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* Right Column: Selected Field Task Details */}
        <div style={{ display: "flex", flexDirection: "column", gap: "24px" }}>
          {!selectedComplaint ? (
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
                justifyContent: "center"
              }}
            >
              <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="var(--border-focus)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" style={{ marginBottom: "12px" }}>
                <rect x="3" y="3" width="18" height="18" rx="2" ry="2"/>
                <line x1="3" y1="9" x2="21" y2="9"/>
                <line x1="9" y1="21" x2="9" y2="9"/>
              </svg>
              <strong style={{ fontSize: "15px", color: "var(--text)" }}>No Work Order Selected</strong>
              <p className="text-muted" style={{ margin: "6px 0 0", fontSize: "13px", maxWidth: "280px" }}>
                Select a task from the dispatch queue to view the generated instructions and safety protocol.
              </p>
            </div>
          ) : (
            <>
              {/* Field Location Map Panel */}
              <div className="card" style={{ padding: 0, overflow: "hidden", display: "flex", flexDirection: "column" }}>
                <div style={{ padding: "16px", borderBottom: "1px solid var(--border)", display: "flex", justifyContent: "space-between", alignItems: "center", background: "var(--bg-soft)" }}>
                  <h3 style={{ margin: 0, fontSize: "15px", display: "flex", alignItems: "center", gap: "8px" }}>
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>
                    Dispatch Coordinates
                  </h3>
                  
                  {/* Conditional GPS Accuracy Badge */}
                  {Number.isFinite(selectedComplaint.latitude) && Number.isFinite(selectedComplaint.longitude) ? (
                    <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                      <span className="text-muted" style={{ fontSize: "11px", fontFamily: "monospace" }}>
                        {selectedComplaint.latitude.toFixed(5)}, {selectedComplaint.longitude.toFixed(5)}
                      </span>
                      <span className={`badge ${selectedComplaint.locationSource === "device" ? "success" : "neutral"}`} style={{ padding: "4px 8px", fontSize: "10px" }}>
                        {selectedComplaint.locationSource === "device" ? "GPS LOCKED" : "MANUAL LOCATION"}
                      </span>
                    </div>
                  ) : (
                    <span className="badge warning" style={{ padding: "4px 8px", fontSize: "10px" }}>WARD ESTIMATE ONLY</span>
                  )}
                </div>

                {/* Embedded GIS Mini-Map */}
                <div style={{ height: "240px", position: "relative", zIndex: 0 }}>
                  <RealCityMap 
                    complaints={[selectedComplaint]} 
                    predictedRisks={[]} 
                    onSelectComplaint={() => {}} // Do nothing on click since it's already selected
                  />
                </div>
              </div>

              {/* Work Order Instructions */}
              <WorkOrderCard
                complaint={selectedComplaint}
                officerProfile={officerProfile}
                onProgress={() => onProgressComplaint(selectedComplaint.id)}
                onEscalate={() => onEscalateComplaint(selectedComplaint.id)}
                onSubmitClosureProof={(closureNote, closureImageUrl) =>
                  onSubmitClosureProof(selectedComplaint.id, closureNote, closureImageUrl)
                }
              />
              
              <CollapsibleSection title="View routing details">
                <AgentTracePanel 
                  complaint={selectedComplaint} 
                  title="System Routing Trace" 
                />
              </CollapsibleSection>
            </>
          )}
        </div>
      </div>
    </section>
  );
}
