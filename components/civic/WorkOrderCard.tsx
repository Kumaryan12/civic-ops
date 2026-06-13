"use client";

import { useState } from "react";
import type { Complaint, IssueType } from "@/types";
import { getHoursUntilDeadline, getSlaState } from "@/lib/agents";
import ImageEvidencePanel from "@/components/shared/ImageEvidencePanel";

interface WorkOrderCardProps {
  complaint: Complaint;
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

const WORK_ORDER_TEMPLATES: Record<IssueType, WorkOrderTemplate> = {
  open_manhole: {
    taskTitle: "Emergency manhole barricading and cover restoration",
    requiredAction:
      "Dispatch emergency field team, barricade the area immediately, replace or secure the manhole cover, and verify road safety before closure.",
    safetyProtocol:
      "Treat as a public safety hazard. Use barricades, cones, reflective tape, and night visibility markers if required.",
    checklist: [
      "Reach location and confirm exact manhole position.",
      "Place temporary barricade before repair work.",
      "Inspect damage around manhole frame.",
      "Replace or secure missing/damaged cover.",
      "Confirm pedestrian and vehicle safety after repair.",
    ],
    closureProof: [
      "Before photo",
      "After photo",
      "Officer closure note",
      "Citizen verification request",
    ],
    verificationRule:
      "System should keep the issue under observation for repeat complaints from the same ward for the next 24 hours.",
  },

  solid_waste_management: {
    taskTitle: "Garbage clearance and sanitation restoration",
    requiredAction:
      "Assign sanitation crew to collect waste, clean the surrounding area, and inspect for repeat dumping risk.",
    safetyProtocol:
      "Use gloves, masks, and waste-handling safety procedure due to possible public health risk.",
    checklist: [
      "Confirm garbage accumulation point.",
      "Collect waste from reported location.",
      "Clean surrounding spillover area.",
      "Check if additional bins or signage are needed.",
      "Mark hotspot if repeated complaints exist.",
    ],
    closureProof: [
      "Before photo",
      "After photo",
      "Waste collection confirmation",
      "Citizen feedback",
    ],
    verificationRule:
      "If duplicate complaints continue after closure, reopen the civic incident cluster automatically.",
  },

  water_leakage: {
    taskTitle: "Water leakage inspection and pipeline repair",
    requiredAction:
      "Send water works team to inspect leakage, isolate affected pipe if required, repair the leak, and restore road safety.",
    safetyProtocol:
      "Use caution around slippery roads and possible underground utility exposure.",
    checklist: [
      "Locate visible water leakage source.",
      "Check if pipeline pressure needs isolation.",
      "Repair damaged pipe or valve.",
      "Clear standing water from road surface.",
      "Confirm water flow has stopped.",
    ],
    closureProof: [
      "Leakage source photo",
      "Repair completion photo",
      "Technician note",
      "Follow-up no-leak confirmation",
    ],
    verificationRule:
      "Monitor for follow-up leakage complaints within the same ward for 48 hours.",
  },

  streetlight_fault: {
    taskTitle: "Streetlight inspection and electrical restoration",
    requiredAction:
      "Assign electrical maintenance team to inspect lamp, wiring, fuse, and power supply, then restore lighting.",
    safetyProtocol:
      "Follow electrical safety procedure and isolate power if physical wiring repair is required.",
    checklist: [
      "Confirm streetlight pole/location.",
      "Check bulb, LED unit, fuse, and wiring.",
      "Repair or replace faulty component.",
      "Test light operation after restoration.",
      "Confirm night-time visibility if possible.",
    ],
    closureProof: [
      "Pole/location photo",
      "Repair proof",
      "Working-light photo",
      "Officer note",
    ],
    verificationRule:
      "If citizen reports darkness again within 72 hours, reopen as recurring electrical fault.",
  },

  road_pothole: {
    taskTitle: "Road pothole repair and surface safety restoration",
    requiredAction:
      "Inspect road damage, apply temporary barricade if needed, fill pothole, and confirm road surface safety.",
    safetyProtocol:
      "Use traffic cones and temporary diversion if the pothole is on an active road.",
    checklist: [
      "Confirm pothole location and size.",
      "Assess traffic safety risk.",
      "Place warning marker if immediate repair is delayed.",
      "Fill and level damaged road section.",
      "Verify surface stability after repair.",
    ],
    closureProof: [
      "Before photo",
      "After repair photo",
      "Material/work note",
      "Road safety confirmation",
    ],
    verificationRule:
      "Track repeat pothole complaints from the same road segment for 7 days.",
  },

  drainage_overflow: {
    taskTitle: "Drainage overflow clearing and flood-risk reduction",
    requiredAction:
      "Dispatch drainage team to clear blockage, remove overflow waste, and inspect stormwater flow.",
    safetyProtocol:
      "Use protective gear due to sewage exposure and possible contaminated water.",
    checklist: [
      "Identify overflow point.",
      "Check drain blockage or backflow source.",
      "Clear solid waste or obstruction.",
      "Disinfect affected surface if required.",
      "Confirm water flow is restored.",
    ],
    closureProof: [
      "Overflow photo",
      "Cleaning proof",
      "Post-clearance drain photo",
      "Officer note",
    ],
    verificationRule:
      "If rainfall is expected, keep the ward marked as a temporary drainage-risk zone.",
  },

  traffic_signal_fault: {
    taskTitle: "Traffic signal fault inspection and restoration",
    requiredAction:
      "Send traffic electrical team to inspect signal controller, power supply, and signal visibility.",
    safetyProtocol:
      "Coordinate with traffic police if the signal fault affects a busy junction.",
    checklist: [
      "Confirm affected traffic signal.",
      "Check controller and power input.",
      "Inspect signal lights and wiring.",
      "Restore signal function.",
      "Confirm traffic movement has normalized.",
    ],
    closureProof: [
      "Fault photo",
      "Signal working photo",
      "Technician note",
      "Traffic normalization confirmation",
    ],
    verificationRule:
      "Escalate immediately if repeat complaints are received from the same junction.",
  },

  illegal_dumping: {
    taskTitle: "Illegal dumping cleanup and hotspot monitoring",
    requiredAction:
      "Clear dumped material, document evidence, and flag location for monitoring if repeated dumping is detected.",
    safetyProtocol:
      "Inspect waste type before handling. Use protective gear for unknown debris.",
    checklist: [
      "Confirm dumping location.",
      "Classify waste type if possible.",
      "Clear dumped material.",
      "Check if signage or surveillance recommendation is needed.",
      "Mark repeat-offender hotspot if applicable.",
    ],
    closureProof: [
      "Before photo",
      "After cleanup photo",
      "Waste type note",
      "Hotspot monitoring flag",
    ],
    verificationRule:
      "If repeated complaints appear in same cluster, recommend enforcement action.",
  },

  other: {
    taskTitle: "General civic issue inspection",
    requiredAction:
      "Inspect the reported location, identify the exact civic issue, and assign corrective action.",
    safetyProtocol: "Follow standard municipal field safety procedure.",
    checklist: [
      "Visit reported location.",
      "Identify exact issue type.",
      "Record officer observation.",
      "Take corrective action or reroute if needed.",
      "Update final status.",
    ],
    closureProof: [
      "Location photo",
      "Officer note",
      "Action taken proof",
      "Citizen verification",
    ],
    verificationRule:
      "If issue category is unclear, supervisor review is required before final closure.",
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

function getSlaText(complaint: Complaint) {
  const state = getSlaState(complaint);
  const hours = getHoursUntilDeadline(complaint);

  if (state === "completed") return "SLA completed";
  if (state === "breached") return `SLA breached ${Math.abs(hours)} hour(s) ago`;
  if (state === "at_risk") return `SLA at risk: ${hours} hour(s) left`;
  return `${hours} hour(s) left before SLA deadline`;
}

export default function WorkOrderCard({
  complaint,
  onProgress,
  onEscalate,
  onSubmitClosureProof,
}: WorkOrderCardProps) {
  const [closureNote, setClosureNote] = useState("");
  const [closureImageUrl, setClosureImageUrl] = useState("");

  const template = WORK_ORDER_TEMPLATES[complaint.issueType];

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
    <div className="work-order enhanced-work-order">
      <div className="work-order-top">
        <div>
          <span className="system-label">AI Generated Work Order</span>
          <h3>{template.taskTitle}</h3>
        </div>

        <span className={`badge ${complaint.priority.toLowerCase()}`}>
          {complaint.priority}
        </span>
      </div>

      <ImageEvidencePanel complaint={complaint} title="Before-photo evidence" />

      {complaint.closureImageUrl && (
        <div className="image-evidence">
          <div className="image-evidence-header">
            <div>
              <span className="system-label">After-photo evidence</span>
              <h3>Officer submitted closure proof</h3>
            </div>

            <span className="badge success">Resolved proof</span>
          </div>

          <img
            src={complaint.closureImageUrl}
            alt={`Closure proof for ${complaint.issueLabel}`}
            className="evidence-image"
          />

          {complaint.closureNote && (
            <p className="small">Closure note: {complaint.closureNote}</p>
          )}
        </div>
      )}

      <div className="work-order-grid">
        <div>
          <span>Department</span>
          <strong>{complaint.departmentName}</strong>
        </div>

        <div>
          <span>Ward</span>
          <strong>{complaint.ward}</strong>
        </div>

        <div>
          <span>Location</span>
          <strong>{complaint.locationText}</strong>
        </div>

        <div>
          <span>SLA state</span>
          <strong>{getSlaText(complaint)}</strong>
        </div>

        <div>
          <span>Severity</span>
          <strong>{complaint.severityScore}/100</strong>
        </div>

        <div>
          <span>Civic cluster</span>
          <strong>{complaint.clusterId}</strong>
        </div>
      </div>

      <div className="work-section">
        <h4>Required field action</h4>
        <p>{template.requiredAction}</p>
      </div>

      <div className="work-section">
        <h4>Safety protocol</h4>
        <p>{template.safetyProtocol}</p>
      </div>

      <div className="work-columns">
        <div className="work-section">
          <h4>Officer checklist</h4>

          <ul className="checklist">
            {template.checklist.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </div>

        <div className="work-section">
          <h4>Closure proof required</h4>

          <ul className="checklist">
            {template.closureProof.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </div>
      </div>

      <div className="closure-proof-panel">
        <span className="system-label">Officer Closure Proof</span>

        <h4>Submit after-photo and closure note</h4>

        <textarea
          className="textarea closure-note"
          value={closureNote}
          placeholder="Example: Waste collected, area cleaned, and road is now clear."
          onChange={(event) => setClosureNote(event.currentTarget.value)}
        />

        <div className="upload-box">
          <input
            className="file-input"
            type="file"
            accept="image/*"
            onChange={handleClosureImageUpload}
          />

          <p>
            Upload after-photo proof showing that the issue has been resolved.
          </p>

          <span>Maximum file size: 2 MB</span>
        </div>

        {closureImageUrl && (
          <div className="upload-preview">
            <img src={closureImageUrl} alt="Closure proof preview" />

            <button
              className="btn secondary"
              type="button"
              onClick={() => setClosureImageUrl("")}
            >
              Remove after-photo
            </button>
          </div>
        )}

        <button className="btn" type="button" onClick={submitClosure}>
          Submit closure proof and mark resolved
        </button>
      </div>

      <div className="verification-box">
        <strong>Resolution Verification Agent</strong>
        <p>{template.verificationRule}</p>
      </div>

      <div className="hero-actions">
        <button className="btn" onClick={onProgress}>
          Mark field progress
        </button>

        <button className="btn secondary" onClick={onEscalate}>
          Request escalation
        </button>
      </div>
    </div>
  );
}