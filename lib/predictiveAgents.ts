import type { Complaint, IssueType } from "@/types";
import {
  escalateComplaint,
  getHoursUntilDeadline,
  getSlaState,
} from "@/lib/agents";

export interface PredictedRisk {
  id: string;
  riskType:
    | "repeat_hotspot"
    | "sla_breach_risk"
    | "rainfall_drainage_risk"
    | "night_safety_risk"
    | "utility_disruption_risk";
  label: string;
  ward: string;
  municipality: string;
  latitude: number;
  longitude: number;
  riskScore: number;
  source: string;
  reason: string;
  recommendedAction: string;
  forecastWindowHours: number;
}

function isOpenComplaint(complaint: Complaint) {
  return !["Resolved", "Citizen Verified", "Closed"].includes(complaint.status);
}

function clamp(value: number, min: number, max: number) {
  return Math.max(min, Math.min(max, value));
}

function issueImpactLabel(issueType: IssueType) {
  const labels: Record<IssueType, string> = {
    solid_waste_management: "Repeat sanitation hotspot",
    water_leakage: "Water utility disruption risk",
    streetlight_fault: "Night-time safety risk",
    road_pothole: "Road safety deterioration risk",
    open_manhole: "Critical public safety risk",
    drainage_overflow: "Drainage overflow risk",
    traffic_signal_fault: "Traffic movement disruption risk",
    illegal_dumping: "Illegal dumping recurrence risk",
    other: "Unclassified civic risk",
  };

  return labels[issueType];
}

function jitterCoordinate(value: number, index: number) {
  const offsets = [0.0011, -0.0012, 0.0018, -0.0016, 0.0008];
  return value + offsets[index % offsets.length];
}

export function buildPredictedRisks(complaints: Complaint[]): PredictedRisk[] {
  const activeComplaints = complaints.filter(isOpenComplaint);
  const predictions: PredictedRisk[] = [];

  const groupedByWardIssue = activeComplaints.reduce<Record<string, Complaint[]>>(
    (acc, complaint) => {
      const key = `${complaint.ward}-${complaint.issueType}`;
      acc[key] = acc[key] ?? [];
      acc[key].push(complaint);
      return acc;
    },
    {}
  );

  Object.entries(groupedByWardIssue).forEach(([key, group], index) => {
    const representative = group[0];
    const totalSignals =
      group.length +
      group.reduce((sum, complaint) => sum + complaint.duplicateCount, 0);

    if (totalSignals < 2) return;

    const riskScore = clamp(
      Math.round(
        representative.severityScore + totalSignals * 4 + group.length * 3
      ),
      45,
      98
    );

    predictions.push({
      id: `PRED-${key}`,
      riskType: "repeat_hotspot",
      label: issueImpactLabel(representative.issueType),
      ward: representative.ward,
      municipality: representative.municipality,
      latitude: jitterCoordinate(representative.latitude, index),
      longitude: jitterCoordinate(representative.longitude, index + 1),
      riskScore,
      source: `${group.length} active complaint(s), ${totalSignals} total signal(s)`,
      reason:
        "Multiple active reports or duplicate signals indicate this area may become a recurring civic hotspot.",
      recommendedAction:
        "Schedule preventive field inspection and merge future citizen reports into the same civic incident cluster.",
      forecastWindowHours: 48,
    });
  });

  activeComplaints.forEach((complaint, index) => {
    const slaState = getSlaState(complaint);
    const hoursLeft = getHoursUntilDeadline(complaint);

    if (slaState === "breached" || slaState === "at_risk") {
      predictions.push({
        id: `PRED-SLA-${complaint.id}`,
        riskType: "sla_breach_risk",
        label: "SLA breach propagation risk",
        ward: complaint.ward,
        municipality: complaint.municipality,
        latitude: jitterCoordinate(complaint.latitude, index + 2),
        longitude: jitterCoordinate(complaint.longitude, index + 3),
        riskScore:
          slaState === "breached"
            ? 96
            : clamp(82 + Math.max(0, 6 - hoursLeft) * 2, 82, 94),
        source: complaint.id,
        reason:
          slaState === "breached"
            ? "This complaint has already crossed its SLA deadline and may affect department efficiency."
            : "This complaint is close to SLA breach and requires supervisor attention.",
        recommendedAction:
          "Auto-escalate to supervisor and place the issue in the priority response queue.",
        forecastWindowHours: Math.max(1, hoursLeft),
      });
    }

    if (
      complaint.issueType === "drainage_overflow" ||
      complaint.issueType === "water_leakage"
    ) {
      predictions.push({
        id: `PRED-RAIN-${complaint.id}`,
        riskType: "rainfall_drainage_risk",
        label: "Rainfall-linked drainage risk",
        ward: complaint.ward,
        municipality: complaint.municipality,
        latitude: jitterCoordinate(complaint.latitude, index + 4),
        longitude: jitterCoordinate(complaint.longitude, index + 5),
        riskScore: clamp(complaint.severityScore + 12, 68, 92),
        source: complaint.id,
        reason:
          "Water leakage or drainage overflow can worsen during rainfall and create local flooding risk.",
        recommendedAction:
          "Pre-position drainage team and monitor nearby low-lying road segments.",
        forecastWindowHours: 24,
      });
    }

    if (complaint.issueType === "streetlight_fault") {
      predictions.push({
        id: `PRED-NIGHT-${complaint.id}`,
        riskType: "night_safety_risk",
        label: "Night-time public safety risk",
        ward: complaint.ward,
        municipality: complaint.municipality,
        latitude: jitterCoordinate(complaint.latitude, index + 1),
        longitude: jitterCoordinate(complaint.longitude, index + 4),
        riskScore: clamp(complaint.severityScore + 18, 60, 88),
        source: complaint.id,
        reason:
          "Unresolved streetlight failures can increase night-time safety risk in public areas.",
        recommendedAction:
          "Schedule same-day electrical inspection before evening hours.",
        forecastWindowHours: 12,
      });
    }
  });

  const uniquePredictions = Array.from(
    new Map(predictions.map((prediction) => [prediction.id, prediction])).values()
  );

  return uniquePredictions
    .sort((a, b) => b.riskScore - a.riskScore)
    .slice(0, 8);
}

export function runAutoEscalationAgent(complaints: Complaint[]): Complaint[] {
  return complaints.map((complaint) => {
    if (!isOpenComplaint(complaint)) return complaint;
    if (complaint.escalationLevel > 0) return complaint;

    const slaState = getSlaState(complaint);
    const hoursLeft = getHoursUntilDeadline(complaint);

    const shouldAutoEscalate =
      slaState === "breached" ||
      (slaState === "at_risk" && hoursLeft <= 6) ||
      (complaint.priority === "Critical" && hoursLeft <= 6);

    if (!shouldAutoEscalate) return complaint;

    return escalateComplaint(complaint);
  });
}