import type { Complaint } from "@/types";
import { WARD_LOCATIONS } from "@/lib/data";
import {
  buildTransparencyReport,
  getHoursUntilDeadline,
  getSlaState,
} from "@/lib/agents";
import { formatDate } from "@/lib/utils/formatters";

export function getSlaBadge(complaint: Complaint) {
  const state = getSlaState(complaint);
  const hours = getHoursUntilDeadline(complaint);

  if (state === "completed") {
    return {
      label: "Completed",
      tone: "success",
    };
  }

  if (state === "breached") {
    return {
      label: `Breached ${Math.abs(hours)}h ago`,
      tone: "critical",
    };
  }

  if (state === "at_risk") {
    return {
      label: `${hours}h left`,
      tone: "warning",
    };
  }

  return {
    label: `${hours}h left`,
    tone: "neutral",
  };
}

export function getCoordinatePosition(latitude: number, longitude: number) {
  const lats = WARD_LOCATIONS.map((ward) => ward.latitude);
  const lngs = WARD_LOCATIONS.map((ward) => ward.longitude);

  const minLat = Math.min(...lats);
  const maxLat = Math.max(...lats);
  const minLng = Math.min(...lngs);
  const maxLng = Math.max(...lngs);

  const x =
    maxLng === minLng
      ? 50
      : ((longitude - minLng) / (maxLng - minLng)) * 74 + 12;

  const y =
    maxLat === minLat
      ? 50
      : (1 - (latitude - minLat) / (maxLat - minLat)) * 70 + 14;

  return {
    left: `${Math.max(8, Math.min(88, x))}%`,
    top: `${Math.max(8, Math.min(84, y))}%`,
  };
}

export function getMapPosition(complaint: Complaint) {
  return getCoordinatePosition(complaint.latitude, complaint.longitude);
}

export function buildReportText(complaints: Complaint[]) {
  const report = buildTransparencyReport(complaints);

  const topIssues = report.topIssues
    .map((item, index) => `${index + 1}. ${item.label}: ${item.count}`)
    .join("\n");

  const departments = report.departmentReports
    .map(
      (item, index) =>
        `${index + 1}. ${item.department}: ${item.total} total, ${
          item.pending
        } pending, ${item.efficiencyScore}/100 efficiency`
    )
    .join("\n");

  const wards = report.wardReports
    .map(
      (item, index) =>
        `${index + 1}. ${item.ward}: ${item.total} total, ${item.pending} pending, ${item.critical} critical`
    )
    .join("\n");

  const recommendations = report.recommendations
    .map((item, index) => `${index + 1}. ${item}`)
    .join("\n");

  return `CivicOps AI Transparency & Governance Report

Generated At: ${formatDate(report.generatedAt)}

Complaint Summary
Total Complaints: ${report.totalComplaints}
Resolved Complaints: ${report.resolvedComplaints}
Pending Complaints: ${report.pendingComplaints}
Critical Complaints: ${report.criticalComplaints}
Escalated Complaints: ${report.escalatedComplaints}
SLA Breached Complaints: ${report.slaBreachedComplaints}
SLA Compliance Rate: ${report.slaComplianceRate}%
Average Resolution Time: ${report.averageResolutionHours} hours

Top Civic Issues
${topIssues || "No issue data available"}

Ward Hotspots
${wards || "No ward data available"}

Department Performance
${departments || "No department data available"}

AI Governance Recommendations
${recommendations || "No recommendations available"}`;
}