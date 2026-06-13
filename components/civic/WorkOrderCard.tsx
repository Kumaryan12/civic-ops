// components/civic/WorkOrderCard.tsx
"use client";

import { useState } from "react";
import type { Complaint, IssueType, WorkOrderGuidance } from "@/types";
import type { FieldOfficerProfile } from "@/lib/officers";
import { getOfficerForComplaint } from "@/lib/officers";
import { getHoursUntilDeadline, getSlaState } from "@/lib/agents";
import { toneClass } from "@/lib/utils/formatters";
import ImageEvidencePanel from "@/components/shared/ImageEvidencePanel";

interface WorkOrderCardProps {
  complaint: Complaint;
  officerProfile?: FieldOfficerProfile;
  onProgress: () => void;
  onEscalate: () => void;
  onSubmitClosureProof?: (
    closureNote: string,
    closureImageUrl?: string
  ) => void;
}

interface WorkOrderTemplate {
  taskTitle: string;
  requiredAction: string;
  safetyProtocol: string;
  checklist: string[];
  closureProof: string[];
  verificationRule: string;
}

// ... [Keep WORK_ORDER_TEMPLATES exactly as they are] ...
const WORK_ORDER_TEMPLATES: Record<IssueType, WorkOrderTemplate> = {
  open_manhole: {
    taskTitle: "Emergency manhole barricading and cover restoration",
    requiredAction: "Dispatch emergency field team, barricade the area immediately, replace or secure the manhole cover, and verify road safety before closure.",
    safetyProtocol: "Treat as a public safety hazard. Use barricades, cones, reflective tape, and night visibility markers if required.",
    checklist: ["Reach location and confirm exact manhole position.", "Place temporary barricade before repair work.", "Inspect damage around manhole frame.", "Replace or secure missing/damaged cover.", "Confirm pedestrian and vehicle safety after repair."],
    closureProof: ["Before photo", "After photo", "Officer closure note", "Citizen verification request"],
    verificationRule: "System should keep the issue under observation for repeat complaints from the same ward for the next 24 hours.",
  },
  solid_waste_management: {
    taskTitle: "Garbage clearance and sanitation restoration",
    requiredAction: "Assign sanitation crew to collect waste, clean the surrounding area, and inspect for repeat dumping risk.",
    safetyProtocol: "Use gloves, masks, and waste-handling safety procedure due to possible public health risk.",
    checklist: ["Confirm garbage accumulation point.", "Collect waste from reported location.", "Clean surrounding spillover area.", "Check if additional bins or signage are needed.", "Mark hotspot if repeated complaints exist."],
    closureProof: ["Before photo", "After photo", "Waste collection confirmation", "Citizen feedback"],
    verificationRule: "If duplicate complaints continue after closure, reopen the civic incident cluster automatically.",
  },
  water_leakage: {
    taskTitle: "Water leakage inspection and pipeline repair",
    requiredAction: "Send water works team to inspect leakage, isolate affected pipe if required, repair the leak, and restore road safety.",
    safetyProtocol: "Use caution around slippery roads and possible underground utility exposure.",
    checklist: ["Locate visible water leakage source.", "Check if pipeline pressure needs isolation.", "Repair damaged pipe or valve.", "Clear standing water from road surface.", "Confirm water flow has stopped."],
    closureProof: ["Leakage source photo", "Repair completion photo", "Technician note", "Follow-up no-leak confirmation"],
    verificationRule: "Monitor for follow-up leakage complaints within the same ward for 48 hours.",
  },
  streetlight_fault: {
    taskTitle: "Streetlight inspection and electrical restoration",
    requiredAction: "Assign electrical maintenance team to inspect lamp, wiring, fuse, and power supply, then restore lighting.",
    safetyProtocol: "Follow electrical safety procedure and isolate power if physical wiring repair is required.",
    checklist: ["Confirm streetlight pole/location.", "Check bulb, LED unit, fuse, and wiring.", "Repair or replace faulty component.", "Test light operation after restoration.", "Confirm night-time visibility if possible."],
    closureProof: ["Pole/location photo", "Repair proof", "Working-light photo", "Officer note"],
    verificationRule: "If citizen reports darkness again within 72 hours, reopen as recurring electrical fault.",
  },
  road_pothole: {
    taskTitle: "Road pothole repair and surface safety restoration",
    requiredAction: "Inspect road damage, apply temporary barricade if needed, fill pothole, and confirm road surface safety.",
    safetyProtocol: "Use traffic cones and temporary diversion if the pothole is on an active road.",
    checklist: ["Confirm pothole location and size.", "Assess traffic safety risk.", "Place warning marker if immediate repair is delayed.", "Fill and level damaged road section.", "Verify surface stability after repair."],
    closureProof: ["Before photo", "After repair photo", "Material/work note", "Road safety confirmation"],
    verificationRule: "Track repeat pothole complaints from the same road segment for 7 days.",
  },
  drainage_overflow: {
    taskTitle: "Drainage overflow clearing and flood-risk reduction",
    requiredAction: "Dispatch drainage team to clear blockage, remove overflow waste, and inspect stormwater flow.",
    safetyProtocol: "Use protective gear due to sewage exposure and possible contaminated water.",
    checklist: ["Identify overflow point.", "Check drain blockage or backflow source.", "Clear solid waste or obstruction.", "Disinfect affected surface if required.", "Confirm water flow is restored."],
    closureProof: ["Overflow photo", "Cleaning proof", "Post-clearance drain photo", "Officer note"],
    verificationRule: "If rainfall is expected, keep the ward marked as a temporary drainage-risk zone.",
  },
  traffic_signal_fault: {
    taskTitle: "Traffic signal fault inspection and restoration",
    requiredAction: "Send traffic electrical team to inspect signal controller, power supply, and signal visibility.",
    safetyProtocol: "Coordinate with traffic police if the signal fault affects a busy junction.",
    checklist: ["Confirm affected traffic signal.", "Check controller and power input.", "Inspect signal lights and wiring.", "Restore signal function.", "Confirm traffic movement has normalized."],
    closureProof: ["Fault photo", "Signal working photo", "Technician note", "Traffic normalization confirmation"],
    verificationRule: "Escalate immediately if repeat complaints are received from the same junction.",
  },
  illegal_dumping: {
    taskTitle: "Illegal dumping cleanup and hotspot monitoring",
    requiredAction: "Clear dumped material, document evidence, and flag location for monitoring if repeated dumping is detected.",
    safetyProtocol: "Inspect waste type before handling. Use protective gear for unknown debris.",
    checklist: ["Confirm dumping location.", "Classify waste type if possible.", "Clear dumped material.", "Check if signage or surveillance recommendation is needed.", "Mark repeat-offender hotspot if applicable."],
    closureProof: ["Before photo", "After cleanup photo", "Waste type note", "Hotspot monitoring flag"],
    verificationRule: "If repeated complaints appear in same cluster, recommend enforcement action.",
  },
  other: {
    taskTitle: "General civic issue inspection",
    requiredAction: "Inspect the reported location, identify the exact civic issue, and assign corrective action.",
    safetyProtocol: "Follow standard municipal field safety procedure.",
    checklist: ["Visit reported location.", "Identify exact issue type.", "Record officer observation.", "Take corrective action or reroute if needed.", "Update final status."],
    closureProof: ["Location photo", "Officer note", "Action taken proof", "Citizen verification"],
    verificationRule: "If issue category is unclear, supervisor review is required before final closure.",
  },
};

function fileToDataUrl(file: File) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();

    reader.onload = () => {
      if (typeof reader.result === "string") {
        resolve(reader.result);
      } else {
        reject(new Error("Could not read image file."));
      }
    };

    reader.onerror = () => reject(new Error("Could not read image file."));
    reader.readAsDataURL(file);
  });
}

function getSlaInfo(complaint: Complaint) {
  const state = getSlaState(complaint);
  const hours = getHoursUntilDeadline(complaint);

  let text = "";
  let color = "var(--text)";

  if (state === "completed") {
    text = "SLA completed";
    color = "var(--success)";
  } else if (state === "breached") {
    text = `Breached by ${Math.abs(hours)}h`;
    color = "var(--critical)";
  } else if (state === "at_risk") {
    text = `${hours}h left (At Risk)`;
    color = "var(--warning)";
  } else {
    text = `${hours}h left`;
    color = "var(--text)";
  }

  return { text, color };
}

export default function WorkOrderCard({
  complaint,
  officerProfile,
  onProgress,
  onEscalate,
  onSubmitClosureProof,
}: WorkOrderCardProps) {
  const [closureNote, setClosureNote] = useState("");
  const [closureImageUrl, setClosureImageUrl] = useState("");

  const template: WorkOrderGuidance = complaint.workOrder ?? {
    ...WORK_ORDER_TEMPLATES[complaint.issueType],
    source: "template",
  };
  const assignedOfficer = officerProfile ?? getOfficerForComplaint(complaint);
  const slaInfo = getSlaInfo(complaint);

  const handleClosureImageUpload = async (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = event.currentTarget.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      alert("Please upload an image file.");
      return;
    }

    const maxSizeMb = 2;
    const maxSizeBytes = maxSizeMb * 1024 * 1024;
    if (file.size > maxSizeBytes) {
      alert(`Please upload an image smaller than ${maxSizeMb} MB.`);
      return;
    }

    const imageUrl = await fileToDataUrl(file);
    setClosureImageUrl(imageUrl);
  };

  const submitClosure = () => {
    if (!onSubmitClosureProof) return;

    onSubmitClosureProof(
      closureNote ||
        "Field officer submitted closure proof and marked the issue as resolved.",
      closureImageUrl || undefined
    );

    setClosureNote("");
    setClosureImageUrl("");
  };

  return (
    <div className="card" style={{ display: "flex", flexDirection: "column", gap: "24px" }}>
      {/* Header */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
        <div>
          <span className="text-brand" style={{ fontSize: "11px", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.05em", display: "block", marginBottom: "6px" }}>
            Generated Work Order
          </span>
          <h3 style={{ margin: 0, fontSize: "20px" }}>{template.taskTitle}</h3>
          <span className="text-muted" style={{ display: "block", marginTop: "6px", fontSize: "11px", textTransform: "uppercase", letterSpacing: "0.05em" }}>
            {template.source === "llm" ? "LLM Generated" : "Template Fallback"}
          </span>
        </div>
        <span className={`badge ${toneClass(complaint.priority)}`}>
          {complaint.priority}
        </span>
      </div>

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
          <span className="text-muted" style={{ display: "block", fontSize: "11px", textTransform: "uppercase", letterSpacing: "0.05em", marginBottom: "4px" }}>Department</span>
          <strong style={{ fontSize: "14px" }}>{complaint.departmentName}</strong>
          {assignedOfficer && (
            <span className="text-muted" style={{ display: "block", marginTop: "4px", fontSize: "11px" }}>
              Field team: {assignedOfficer.name}
            </span>
          )}
        </div>
        <div>
          <span className="text-muted" style={{ display: "block", fontSize: "11px", textTransform: "uppercase", letterSpacing: "0.05em", marginBottom: "4px" }}>Location</span>
          <strong style={{ fontSize: "14px" }}>{complaint.ward} - {complaint.locationText}</strong>
          {complaint.ward === "Jurisdiction pending" && (
            <span className="text-muted" style={{ display: "block", marginTop: "4px", fontSize: "11px" }}>
              Jurisdiction pending - exact GPS captured
            </span>
          )}
        </div>
        <div>
          <span className="text-muted" style={{ display: "block", fontSize: "11px", textTransform: "uppercase", letterSpacing: "0.05em", marginBottom: "4px" }}>Coordinates</span>
          <strong style={{ fontSize: "14px", fontFamily: "monospace" }}>
            {complaint.latitude.toFixed(5)}, {complaint.longitude.toFixed(5)}
          </strong>
        </div>
        <div>
          <span className="text-muted" style={{ display: "block", fontSize: "11px", textTransform: "uppercase", letterSpacing: "0.05em", marginBottom: "4px" }}>Location Source</span>
          <strong style={{ fontSize: "14px" }}>
            {complaint.locationSource === "device" ? "GPS location" : "Manual location"}
          </strong>
          {typeof complaint.locationAccuracy === "number" && (
            <span className="text-muted" style={{ display: "block", marginTop: "4px", fontSize: "11px" }}>
              Accuracy: {Math.round(complaint.locationAccuracy)}m
            </span>
          )}
        </div>
        <div>
          <span className="text-muted" style={{ display: "block", fontSize: "11px", textTransform: "uppercase", letterSpacing: "0.05em", marginBottom: "4px" }}>SLA Status</span>
          <strong style={{ fontSize: "14px", color: slaInfo.color }}>{slaInfo.text}</strong>
        </div>
        <div>
          <span className="text-muted" style={{ display: "block", fontSize: "11px", textTransform: "uppercase", letterSpacing: "0.05em", marginBottom: "4px" }}>Cluster ID</span>
          <strong style={{ fontSize: "14px", fontFamily: "monospace" }}>{complaint.clusterId}</strong>
        </div>
      </div>

      {/* Instructions & Checklists */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr", gap: "16px" }}>
        <div style={{ padding: "16px", border: "1px solid var(--border)", borderRadius: "var(--radius-md)", background: "var(--bg-soft)" }}>
          <h4 style={{ margin: "0 0 8px", fontSize: "13px", color: "var(--brand)", textTransform: "uppercase", letterSpacing: "0.05em" }}>Required Field Action</h4>
          <p style={{ margin: 0, fontSize: "14px", lineHeight: "1.5" }}>{template.requiredAction}</p>
        </div>

        <div style={{ padding: "16px", border: "1px solid rgba(245, 158, 11, 0.2)", borderRadius: "var(--radius-md)", background: "rgba(245, 158, 11, 0.05)" }}>
          <h4 style={{ margin: "0 0 8px", fontSize: "13px", color: "var(--warning)", textTransform: "uppercase", letterSpacing: "0.05em", display: "flex", alignItems: "center", gap: "6px" }}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>
            Safety Protocol
          </h4>
          <p style={{ margin: 0, fontSize: "14px", lineHeight: "1.5" }}>{template.safetyProtocol}</p>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: "16px" }}>
          <div>
            <h4 style={{ margin: "0 0 12px", fontSize: "14px" }}>Officer Checklist</h4>
            <ul style={{ margin: 0, padding: 0, listStyle: "none", display: "flex", flexDirection: "column", gap: "8px" }}>
              {template.checklist.map((item) => (
                <li key={item} style={{ display: "flex", alignItems: "flex-start", gap: "8px", fontSize: "13px", color: "var(--text)" }}>
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--brand)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0, marginTop: "2px" }}><polyline points="20 6 9 17 4 12"/></svg>
                  {item}
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h4 style={{ margin: "0 0 12px", fontSize: "14px" }}>Closure Proof Required</h4>
            <ul style={{ margin: 0, padding: 0, listStyle: "none", display: "flex", flexDirection: "column", gap: "8px" }}>
              {template.closureProof.map((item) => (
                <li key={item} style={{ display: "flex", alignItems: "flex-start", gap: "8px", fontSize: "13px", color: "var(--text)" }}>
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--muted)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0, marginTop: "2px" }}><rect x="3" y="3" width="18" height="18" rx="2" ry="2"/><line x1="9" y1="3" x2="9" y2="21"/></svg>
                  {item}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      <div style={{ height: "1px", background: "var(--border)", margin: "8px 0" }} />

      {/* Media Evidence Display */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: "16px" }}>
        <div style={{ height: "300px" }}>
          <ImageEvidencePanel complaint={complaint} title="Reported Issue (Before)" />
        </div>

        {complaint.closureImageUrl && (
          <div className="card" style={{ height: "300px", display: "flex", flexDirection: "column", padding: 0, overflow: "hidden" }}>
            <div style={{ padding: "16px", borderBottom: "1px solid var(--border)", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <div>
                <h3 style={{ margin: "0 0 4px", fontSize: "14px" }}>Resolution (After)</h3>
                <p className="text-muted" style={{ margin: 0, fontSize: "11px", textTransform: "uppercase" }}>Officer Proof</p>
              </div>
              <span className="badge success">Resolved</span>
            </div>
            <div style={{ flexGrow: 1, backgroundColor: "#000", display: "flex", alignItems: "center", justifyContent: "center" }}>
              <img src={complaint.closureImageUrl} alt="Closure proof" style={{ width: "100%", maxHeight: "100%", objectFit: "contain" }} />
            </div>
          </div>
        )}
      </div>

      {/* Action / Closure Form Area */}
      {!complaint.closureImageUrl && (
        <div style={{ padding: "20px", border: "1px solid var(--border)", borderRadius: "var(--radius-md)", background: "var(--bg-soft)", display: "flex", flexDirection: "column", gap: "16px" }}>
          <div>
            <h4 style={{ margin: "0 0 4px", fontSize: "16px" }}>Submit Work Closure</h4>
            <p className="text-muted" style={{ margin: 0, fontSize: "13px" }}>Provide final status note and photographic evidence of completion.</p>
          </div>

          <textarea
            className="textarea"
            value={closureNote}
            placeholder="Field notes (e.g. Area cleaned, barricades removed...)"
            onChange={(event) => setClosureNote(event.currentTarget.value)}
            style={{ minHeight: "80px" }}
          />

          <div 
            style={{ 
              border: "1px dashed var(--border-focus)", 
              borderRadius: "var(--radius-sm)", 
              padding: "16px", 
              textAlign: "center",
              background: "var(--bg)"
            }}
          >
            <input
              type="file"
              accept="image/*"
              onChange={handleClosureImageUpload}
              style={{ display: "block", width: "100%", fontSize: "13px", color: "var(--muted)", marginBottom: "8px" }}
            />
            <span className="text-muted" style={{ fontSize: "11px" }}>Max size: 2MB (JPEG, PNG)</span>
          </div>

          {closureImageUrl && (
            <div style={{ position: "relative", borderRadius: "var(--radius-sm)", overflow: "hidden", border: "1px solid var(--border)" }}>
              <img src={closureImageUrl} alt="Preview" style={{ width: "100%", maxHeight: "200px", objectFit: "cover", display: "block" }} />
              <button 
                type="button" 
                className="btn secondary" 
                onClick={() => setClosureImageUrl("")}
                style={{ position: "absolute", top: "8px", right: "8px", background: "rgba(15, 23, 42, 0.8)", border: "1px solid rgba(255,255,255,0.1)" }}
              >
                Remove
              </button>
            </div>
          )}

          <div style={{ display: "flex", gap: "12px", marginTop: "8px" }}>
            <button className="btn primary" style={{ flex: 1 }} onClick={submitClosure}>
              Submit Proof & Resolve
            </button>
          </div>
        </div>
      )}

      {/* Verification AI Note */}
      <div style={{ display: "flex", alignItems: "flex-start", gap: "12px", padding: "16px", background: "rgba(14, 165, 233, 0.05)", border: "1px solid rgba(14, 165, 233, 0.2)", borderRadius: "var(--radius-md)" }}>
        <div style={{ background: "rgba(14, 165, 233, 0.1)", color: "var(--brand)", padding: "8px", borderRadius: "8px" }}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 22c5.523 0 10-4.477 10-10S17.523 2 12 2 2 6.477 2 12s4.477 10 10 10z"/><path d="M12 16v-4"/><path d="M12 8h.01"/></svg>
        </div>
        <div>
          <strong style={{ display: "block", fontSize: "14px", color: "var(--text)", marginBottom: "4px" }}>Automated Resolution Monitor</strong>
          <p className="text-muted" style={{ margin: 0, fontSize: "13px", lineHeight: "1.5" }}>{template.verificationRule}</p>
        </div>
      </div>

      {/* Global Actions */}
      <div style={{ display: "flex", justifyContent: "flex-end", gap: "12px", paddingTop: "16px", borderTop: "1px solid var(--border)" }}>
        <button className="btn secondary" onClick={onEscalate}>
          Escalate to Supervisor
        </button>
        <button className="btn" onClick={onProgress}>
          Mark Work in Progress
        </button>
      </div>
    </div>
  );
}
