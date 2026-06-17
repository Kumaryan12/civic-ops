import {
  DEPARTMENTS,
  ISSUE_LABELS,
  SLA_HOURS,
  WARD_LOCATIONS,
} from "@/lib/data";
import { findNearestChennaiWard } from "@/lib/utils/location";
import {
  appendNotificationAudit,
  createNotificationAuditItem,
} from "@/lib/services/notificationAudit";
import {
  getMunicipalRoutingTarget,
} from "@/lib/services/municipalRouting";
import type {
  AgentTraceItem,
  AiComplaintAnalysis,
  Complaint,
  ComplaintInput,
  ComplaintStatus,
  IssueType,
  Priority,
  SlaState,
  TransparencyReport,
  WardLocation,
} from "@/types";

export const STATUS_FLOW: ComplaintStatus[] = [
  "Reported",
  "Assigned",
  "In Progress",
  "Inspection Scheduled",
  "Resolved",
  "Citizen Verified",
  "Closed",
];

const ISSUE_KEYWORDS: Array<{
  issueType: IssueType;
  keywords: string[];
}> = [
  {
    issueType: "open_manhole",
    keywords: ["open manhole", "manhole", "drain cover", "uncovered drain"],
  },
  {
    issueType: "water_leakage",
    keywords: ["water leakage", "leakage", "pipe burst", "water leak", "pipeline"],
  },
  {
    issueType: "drainage_overflow",
    keywords: ["drainage", "overflow", "sewage", "sewer", "flooded drain"],
  },
  {
    issueType: "traffic_signal_fault",
    keywords: ["traffic signal", "signal not working", "red light", "traffic light"],
  },
  {
    issueType: "streetlight_fault",
    keywords: ["streetlight", "street light", "lamp post", "dark road", "light not working"],
  },
  {
    issueType: "road_pothole",
    keywords: ["pothole", "road broken", "damaged road", "road damage", "crater"],
  },
  {
    issueType: "illegal_dumping",
    keywords: ["illegal dumping", "dumping", "construction waste", "debris"],
  },
  {
    issueType: "solid_waste_management",
    keywords: ["garbage", "waste", "trash", "not collected", "bad smell", "dustbin"],
  },
];

const RISK_KEYWORDS = [
  "school",
  "hospital",
  "accident",
  "danger",
  "unsafe",
  "children",
  "elderly",
  "main road",
  "traffic",
  "bad smell",
  "disease",
  "mosquito",
  "blocked",
  "flood",
  "night",
];

function includesAny(text: string, keywords: string[]) {
  return keywords.some((keyword) => text.includes(keyword));
}

function normalizeLocationText(text: string) {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function makeId(prefix: string) {
  const random = Math.random().toString(36).slice(2, 7).toUpperCase();
  return `${prefix}-${Date.now().toString().slice(-5)}-${random}`;
}

function addHours(date: Date, hours: number) {
  return new Date(date.getTime() + hours * 60 * 60 * 1000);
}

export function classifyIssue(description: string): IssueType {
  const text = description.toLowerCase();

  const match = ISSUE_KEYWORDS.find((item) => includesAny(text, item.keywords));

  return match?.issueType ?? "other";
}

export function extractLocation(input: ComplaintInput): string {
  const combined = `${input.locationText} ${input.description}`.toLowerCase();

  const sectorMatch = combined.match(/sector\s*\d+/i);
  if (sectorMatch) return sectorMatch[0];

  const wardMatch = combined.match(/ward\s*\d+/i);
  if (wardMatch) return wardMatch[0];

  const nearMatch = combined.match(/near\s+([a-z0-9\s]{3,40})/i);
  if (nearMatch) return nearMatch[1].trim();

  if (input.locationText.trim().length > 0) {
    return input.locationText.trim();
  }

  return "unspecified civic location";
}

export function mapLocationToWard(locationText: string): WardLocation {
  const normalized = normalizeLocationText(locationText);

  const directMatch = WARD_LOCATIONS.find((location) =>
    normalized.includes(normalizeLocationText(location.key))
  );

  if (directMatch) return directMatch;

  const sectorMatch = normalized.match(/sector\s*(\d+)/i);
  if (sectorMatch) {
    const sectorNumber = sectorMatch[1];
    const sectorLocation = WARD_LOCATIONS.find((location) =>
      location.key.includes(`sector ${sectorNumber}`)
    );

    if (sectorLocation) return sectorLocation;
  }

  return {
    key: "chennai civic area",
    ward: "Chennai ward pending",
    municipality: "Greater Chennai Corporation",
    latitude: 13.0827,
    longitude: 80.2707,
  };
}

export function routeDepartment(issueType: IssueType) {
  return (
    DEPARTMENTS.find((department) => department.handles.includes(issueType)) ??
    DEPARTMENTS[DEPARTMENTS.length - 1]
  );
}

export function detectUrgencySignals(description: string): string[] {
  const text = description.toLowerCase();
  const signals: string[] = [];

  if (includesAny(text, ["school", "children"])) signals.push("school zone risk");
  if (includesAny(text, ["hospital"])) signals.push("hospital access risk");
  if (includesAny(text, ["main road", "traffic", "vehicles"])) {
    signals.push("traffic impact");
  }
  if (includesAny(text, ["bad smell", "disease", "mosquito"])) {
    signals.push("public health risk");
  }
  if (includesAny(text, ["danger", "unsafe", "accident"])) {
    signals.push("immediate safety hazard");
  }
  if (includesAny(text, ["5 days", "4 days", "week", "many days"])) {
    signals.push("delay already observed");
  }
  if (signals.length === 0 && includesAny(text, RISK_KEYWORDS)) {
    signals.push("civic risk signal detected");
  }

  return signals;
}

export function calculateSeverity(
  issueType: IssueType,
  description: string,
  duplicateCount: number
) {
  const text = description.toLowerCase();

  const baseScore: Record<IssueType, number> = {
    open_manhole: 88,
    traffic_signal_fault: 76,
    drainage_overflow: 72,
    water_leakage: 66,
    road_pothole: 60,
    illegal_dumping: 58,
    solid_waste_management: 55,
    streetlight_fault: 46,
    other: 35,
  };

  let score = baseScore[issueType];

  if (includesAny(text, ["school", "children"])) score += 8;
  if (includesAny(text, ["hospital"])) score += 8;
  if (includesAny(text, ["main road", "traffic", "vehicles"])) score += 8;
  if (includesAny(text, ["bad smell", "disease", "mosquito"])) score += 8;
  if (includesAny(text, ["danger", "unsafe", "accident"])) score += 10;
  if (includesAny(text, ["5 days", "4 days", "week", "many days"])) score += 6;

  if (duplicateCount >= 10) score += 12;
  else if (duplicateCount >= 5) score += 8;
  else if (duplicateCount >= 2) score += 4;

  return Math.max(0, Math.min(100, score));
}

export function getPriority(score: number): Priority {
  if (score >= 85) return "Critical";
  if (score >= 70) return "High";
  if (score >= 45) return "Medium";
  return "Low";
}

export function getSlaHours(issueType: IssueType, priority: Priority) {
  const base = SLA_HOURS[issueType];

  if (priority === "Critical") return Math.min(base, 6);
  if (priority === "High") return Math.min(base, 24);
  if (priority === "Low") return Math.max(base, 72);

  return base;
}

export function findDuplicates(
  issueType: IssueType,
  ward: string,
  complaints: Complaint[]
) {
  return complaints.filter((complaint) => {
    const activeStatus =
      complaint.status !== "Closed" && complaint.status !== "Citizen Verified";

    return (
      activeStatus &&
      complaint.issueType === issueType &&
      complaint.ward === ward
    );
  });
}

export function processComplaint(
  input: ComplaintInput,
  existingComplaints: Complaint[],
  aiAnalysis?: AiComplaintAnalysis | null
): Complaint {
  const now = new Date();

  const fallbackIssueType = classifyIssue(input.description);
  const issueType = aiAnalysis?.issueType ?? fallbackIssueType;
  const issueLabel = aiAnalysis?.issueLabel || ISSUE_LABELS[issueType];
  const manualLocationText = extractLocation(input);

  const hasDeviceLocation =
    typeof input.latitude === "number" && typeof input.longitude === "number";

  const mappedLocation = hasDeviceLocation
    ? findNearestChennaiWard(input.latitude as number, input.longitude as number) ??
      {
        key: "device gps location",
        ward: "Jurisdiction pending",
        municipality: "Outside Chennai reference area",
        latitude: input.latitude as number,
        longitude: input.longitude as number,
      }
    : mapLocationToWard(manualLocationText);

  const locationText = hasDeviceLocation
    ? input.locationText.trim() || "Device GPS location"
    : manualLocationText;

  const finalLatitude = hasDeviceLocation
    ? (input.latitude as number)
    : mappedLocation.latitude;

  const finalLongitude = hasDeviceLocation
    ? (input.longitude as number)
    : mappedLocation.longitude;

  const locationSource: "manual" | "device" = hasDeviceLocation
    ? "device"
    : "manual";

  const duplicates = findDuplicates(
    issueType,
    mappedLocation.ward,
    existingComplaints
  );

  const duplicateCount = duplicates.length;

  const severityScore = calculateSeverity(
    issueType,
    input.description,
    duplicateCount
  );

  const priority = getPriority(severityScore);
  const department = routeDepartment(issueType);
  const slaHours = getSlaHours(issueType, priority);
  const slaDeadline = addHours(now, slaHours);
  const urgencySignals =
    aiAnalysis && aiAnalysis.urgencySignals.length > 0
      ? aiAnalysis.urgencySignals
      : detectUrgencySignals(input.description);

  const clusterId =
    duplicates[0]?.clusterId ??
    `CL-${mappedLocation.ward.replace(/\s+/g, "").toUpperCase()}-${issueType
      .replace(/_/g, "-")
      .toUpperCase()}`;

  const trace: AgentTraceItem[] = [
    {
      agent: "LLM Complaint Understanding Agent",
      decision: aiAnalysis
        ? `Classified as ${issueLabel}`
        : `Deterministic fallback classified as ${ISSUE_LABELS[issueType]}`,
      confidence: aiAnalysis?.confidence ?? (issueType === "other" ? 0.62 : 0.92),
      detail: aiAnalysis
        ? `${aiAnalysis.summary} ${aiAnalysis.reasoning}${
            aiAnalysis.riskFactors.length > 0
              ? ` Risk factors: ${aiAnalysis.riskFactors.join(", ")}.`
              : ""
          }`
        : "LLM classifier was unavailable or returned invalid output, so deterministic keyword classification was used.",
    },
    {
      agent: "Complaint Understanding Agent",
      decision: `Detected ${issueLabel}`,
      confidence: aiAnalysis?.confidence ?? (issueType === "other" ? 0.62 : 0.92),
      detail:
        aiAnalysis
          ? "Natural language complaint understanding completed before deterministic routing, SLA, and duplicate agents ran."
          : issueType === "other"
          ? "No strong civic keyword found, so the complaint is routed to the civic response cell."
          : "Complaint text matched civic issue patterns and risk words.",
    },
    {
      agent: "Location Intelligence Agent",
      decision:
        locationSource === "device"
          ? mappedLocation.ward === "Jurisdiction pending"
            ? "Exact GPS captured; jurisdiction pending"
            : `GPS mapped to ${mappedLocation.ward}`
          : `Mapped manual location to ${mappedLocation.ward}`,
      confidence:
        locationSource === "device" && mappedLocation.ward !== "Jurisdiction pending"
          ? 0.9
          : locationSource === "device"
          ? 0.74
          : 0.82,
      detail:
        locationSource === "device"
          ? mappedLocation.ward === "Jurisdiction pending"
            ? `Device coordinates ${finalLatitude.toFixed(
                5
              )}, ${finalLongitude.toFixed(
                5
              )} are outside the Chennai reference area. A municipal GIS lookup is required before dispatch.`
            : `Device coordinates ${finalLatitude.toFixed(
                5
              )}, ${finalLongitude.toFixed(5)} matched nearest Chennai reference point for ${
                mappedLocation.municipality
              }.`
          : `${manualLocationText} mapped to ${mappedLocation.municipality}.`,
    },
    {
      agent: "Department Routing Agent",
      decision: `Assigned to ${department.name}`,
      confidence: 0.94,
      detail: `${issueLabel} is handled by ${department.name}.`,
    },
    {
      agent: "Duplicate Detection Agent",
      decision:
        duplicateCount > 0
          ? `Found ${duplicateCount} similar active complaint(s)`
          : "No duplicate active complaint found",
      confidence: duplicateCount > 0 ? 0.86 : 0.78,
      detail:
        duplicateCount > 0
          ? `Complaint merged into cluster ${clusterId}.`
          : `New civic incident cluster created: ${clusterId}.`,
    },
    {
      agent: "Priority & Severity Agent",
      decision: `${priority} priority with severity score ${severityScore}/100`,
      confidence: 0.9,
      detail:
        urgencySignals.length > 0
          ? `Risk signals: ${urgencySignals.join(", ")}.`
          : "No major risk signal detected beyond standard civic impact.",
    },
    {
      agent: "SLA Management Agent",
      decision: `${slaHours} hour SLA assigned`,
      confidence: 0.96,
      detail: `Deadline set to ${slaDeadline.toLocaleString()}.`,
    },
    {
      agent: "Escalation Agent",
      decision: "Monitoring enabled",
      confidence: 0.88,
      detail:
        priority === "Critical"
          ? "Critical issue will be escalated immediately if SLA risk appears."
          : "Complaint will be escalated if SLA breach risk is detected.",
    },
  ];

  const complaint: Complaint = {
    id: makeId("CMP"),
    title: `${issueLabel} - ${locationText}`,
    citizenName: input.citizenName.trim() || "Anonymous Citizen",
    citizenContact: input.citizenContact.trim() || "Not provided",
    description: input.description.trim(),
    imageHint: input.imageHint?.trim(),
    imageUrl: input.imageUrl?.trim(),
    issueType,
    issueLabel,
    urgencySignals,
    locationText,
    ward: mappedLocation.ward,
    municipality: mappedLocation.municipality,
    latitude: finalLatitude,
    longitude: finalLongitude,
    locationSource,
    locationAccuracy: input.locationAccuracy,
    departmentId: department.id,
    departmentName: department.name,
    severityScore,
    priority,
    status: "Assigned",
    slaHours,
    slaDeadline: slaDeadline.toISOString(),
    duplicateCount,
    clusterId,
    escalationLevel: 0,
    createdAt: now.toISOString(),
    updatedAt: now.toISOString(),
    statusHistory: [
      {
        status: "Reported",
        note: "Complaint submitted by citizen.",
        by: "Citizen Portal",
        at: now.toISOString(),
      },
      {
        status: "Assigned",
        note: `Auto-routed to ${department.name}.`,
        by: "Master Orchestrator",
        at: now.toISOString(),
      },
    ],
    agentTrace: trace,
  };

  const municipalTarget = getMunicipalRoutingTarget(complaint);

  return appendNotificationAudit(complaint, [
    createNotificationAuditItem({
      event: "citizen_acknowledgement",
      recipientRole: "Citizen",
      recipient: complaint.citizenContact,
      channel: "portal",
      status: "queued",
      provider: "local-demo",
      message: `Complaint ${complaint.id} registered with ${complaint.departmentName}.`,
      at: now.toISOString(),
    }),
    createNotificationAuditItem({
      event: "department_assignment",
      recipientRole: "GCC zone routing desk",
      recipient: municipalTarget.to,
      channel: "console",
      status: "queued",
      provider: "local-demo",
      message: `${complaint.issueLabel} queued for ${municipalTarget.ward}, ${municipalTarget.zone}.`,
      at: now.toISOString(),
    }),
  ]);
}

export function getSlaState(complaint: Complaint): SlaState {
  if (
    complaint.status === "Resolved" ||
    complaint.status === "Citizen Verified" ||
    complaint.status === "Closed"
  ) {
    return "completed";
  }

  const now = Date.now();
  const deadline = new Date(complaint.slaDeadline).getTime();
  const hoursLeft = (deadline - now) / (1000 * 60 * 60);

  if (hoursLeft < 0) return "breached";
  if (hoursLeft <= 6) return "at_risk";
  return "safe";
}

export function getHoursUntilDeadline(complaint: Complaint) {
  const now = Date.now();
  const deadline = new Date(complaint.slaDeadline).getTime();
  return Math.round((deadline - now) / (1000 * 60 * 60));
}

export function advanceComplaintStatus(complaint: Complaint): Complaint {
  const currentIndex = STATUS_FLOW.indexOf(complaint.status);
  const nextStatus =
    STATUS_FLOW[Math.min(currentIndex + 1, STATUS_FLOW.length - 1)];

  const now = new Date().toISOString();

  return {
    ...complaint,
    status: nextStatus,
    updatedAt: now,
    statusHistory: [
      ...complaint.statusHistory,
      {
        status: nextStatus,
        note: `Status moved from ${complaint.status} to ${nextStatus}.`,
        by: "Admin Officer",
        at: now,
      },
    ],
  };
}

export function escalateComplaint(complaint: Complaint): Complaint {
  const department = routeDepartment(complaint.issueType);
  const nextLevel = complaint.escalationLevel + 1;

  let escalatedTo = department.supervisor;

  if (nextLevel === 2) escalatedTo = department.escalationOfficer;
  if (nextLevel >= 3) escalatedTo = "Municipal Commissioner Cell";

  const now = new Date().toISOString();

  const escalatedComplaint: Complaint = {
    ...complaint,
    escalationLevel: nextLevel,
    escalatedTo,
    updatedAt: now,
    statusHistory: [
      ...complaint.statusHistory,
      {
        status: complaint.status,
        note: `Escalation level ${nextLevel} triggered to ${escalatedTo}.`,
        by: "Escalation Agent",
        at: now,
      },
    ],
    agentTrace: [
      ...complaint.agentTrace,
      {
        agent: "Escalation Agent",
        decision: `Escalated to ${escalatedTo}`,
        confidence: 0.93,
        detail: `Escalation triggered because SLA state is ${getSlaState(
          complaint
        )}.`,
      },
    ],
  };

  const municipalTarget = getMunicipalRoutingTarget(escalatedComplaint);

  return appendNotificationAudit(
    escalatedComplaint,
    createNotificationAuditItem({
      event: "escalation_alert",
      recipientRole: escalatedTo,
      recipient: municipalTarget.to,
      channel: "console",
      status: "queued",
      provider: "local-demo",
      message: `Escalation level ${nextLevel} queued for ${municipalTarget.ward}, ${municipalTarget.zone}.`,
      at: now,
    })
  );
}

function average(numbers: number[]) {
  if (numbers.length === 0) return 0;
  return numbers.reduce((sum, value) => sum + value, 0) / numbers.length;
}

function groupCount<T extends string>(items: T[]) {
  return items.reduce<Record<string, number>>((acc, item) => {
    acc[item] = (acc[item] ?? 0) + 1;
    return acc;
  }, {});
}

export function buildTransparencyReport(
  complaints: Complaint[]
): TransparencyReport {
  const total = complaints.length;

  const resolved = complaints.filter((complaint) =>
    ["Resolved", "Citizen Verified", "Closed"].includes(complaint.status)
  ).length;

  const pending = total - resolved;

  const critical = complaints.filter(
    (complaint) => complaint.priority === "Critical"
  ).length;

  const escalated = complaints.filter(
    (complaint) => complaint.escalationLevel > 0
  ).length;

  const breached = complaints.filter(
    (complaint) => getSlaState(complaint) === "breached"
  ).length;

  const completedDurations = complaints
    .filter((complaint) =>
      ["Resolved", "Citizen Verified", "Closed"].includes(complaint.status)
    )
    .map((complaint) => {
      const start = new Date(complaint.createdAt).getTime();
      const end = new Date(complaint.updatedAt).getTime();
      return Math.max(1, (end - start) / (1000 * 60 * 60));
    });

  const issueCounts = groupCount(complaints.map((complaint) => complaint.issueType));

  const topIssues = Object.entries(issueCounts)
    .map(([issueType, count]) => ({
      label: ISSUE_LABELS[issueType as IssueType],
      count,
    }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 5);

  const wardNames = Array.from(new Set(complaints.map((complaint) => complaint.ward)));

  const wardReports = wardNames
    .map((ward) => {
      const wardComplaints = complaints.filter(
        (complaint) => complaint.ward === ward
      );

      return {
        ward,
        total: wardComplaints.length,
        critical: wardComplaints.filter(
          (complaint) => complaint.priority === "Critical"
        ).length,
        pending: wardComplaints.filter(
          (complaint) =>
            !["Resolved", "Citizen Verified", "Closed"].includes(
              complaint.status
            )
        ).length,
      };
    })
    .sort((a, b) => b.total - a.total);

  const departmentNames = Array.from(
    new Set(complaints.map((complaint) => complaint.departmentName))
  );

  const departmentReports = departmentNames
    .map((department) => {
      const departmentComplaints = complaints.filter(
        (complaint) => complaint.departmentName === department
      );

      const departmentResolved = departmentComplaints.filter((complaint) =>
        ["Resolved", "Citizen Verified", "Closed"].includes(complaint.status)
      ).length;

      const departmentBreached = departmentComplaints.filter(
        (complaint) => getSlaState(complaint) === "breached"
      ).length;

      const totalDepartmentComplaints = departmentComplaints.length;

      const efficiencyScore =
        totalDepartmentComplaints === 0
          ? 100
          : Math.max(
              0,
              Math.round(
                ((departmentResolved * 1.2 - departmentBreached * 0.6) /
                  totalDepartmentComplaints) *
                  100
              )
            );

      return {
        department,
        total: totalDepartmentComplaints,
        resolved: departmentResolved,
        pending: totalDepartmentComplaints - departmentResolved,
        slaBreached: departmentBreached,
        efficiencyScore,
      };
    })
    .sort((a, b) => b.total - a.total);

  const recommendations: string[] = [];

  if (breached > 0) {
    recommendations.push(
      "Prioritize SLA-breached complaints and trigger supervisor-level review."
    );
  }

  if (critical > 0) {
    recommendations.push(
      "Deploy emergency field teams for critical public safety complaints."
    );
  }

  if (topIssues[0]) {
    recommendations.push(
      `Create a focused action plan for ${topIssues[0].label}, currently the highest complaint category.`
    );
  }

  if (wardReports[0]) {
    recommendations.push(
      `Increase monitoring in ${wardReports[0].ward}, the current civic hotspot.`
    );
  }

  if (recommendations.length === 0) {
    recommendations.push("Maintain current civic response performance.");
  }

  return {
    generatedAt: new Date().toISOString(),
    totalComplaints: total,
    resolvedComplaints: resolved,
    pendingComplaints: pending,
    criticalComplaints: critical,
    escalatedComplaints: escalated,
    slaBreachedComplaints: breached,
    slaComplianceRate:
      total === 0 ? 100 : Math.round(((total - breached) / total) * 100),
    averageResolutionHours: Math.round(average(completedDurations)),
    topIssues,
    wardReports,
    departmentReports,
    recommendations,
  };
}

export function verifyResolutionByCitizen(complaint: Complaint): Complaint {
  const now = new Date().toISOString();

  const verifiedComplaint: Complaint = {
    ...complaint,
    status: "Citizen Verified",
    verificationStatus: "verified",
    updatedAt: now,
    statusHistory: [
      ...complaint.statusHistory,
      {
        status: "Citizen Verified",
        note: "Citizen confirmed that the civic issue has been resolved.",
        by: "Resolution Verification Agent",
        at: now,
      },
    ],
    agentTrace: [
      ...complaint.agentTrace,
      {
        agent: "Resolution Verification Agent",
        decision: "Resolution verified by citizen",
        confidence: 0.95,
        detail:
          "Citizen feedback confirms that the reported civic issue has been fixed.",
      },
    ],
  };

  return appendNotificationAudit(
    verifiedComplaint,
    createNotificationAuditItem({
      event: "citizen_resolution_confirmed",
      recipientRole: "GCC closure desk",
      recipient: getMunicipalRoutingTarget(verifiedComplaint).to,
      channel: "portal",
      status: "manual",
      provider: "citizen-portal",
      message: `Citizen confirmed resolution for ${verifiedComplaint.id}.`,
      at: now,
    })
  );
}

export function rejectResolutionByCitizen(complaint: Complaint): Complaint {
  const now = new Date().toISOString();
  const escalatedComplaint = escalateComplaint(complaint);

  const reopenedComplaint: Complaint = {
    ...escalatedComplaint,
    status: "In Progress",
    verificationStatus: "reopened",
    updatedAt: now,
    statusHistory: [
      ...escalatedComplaint.statusHistory,
      {
        status: "In Progress",
        note:
          "Citizen reported that the issue is not actually resolved. Complaint reopened for field review.",
        by: "Resolution Verification Agent",
        at: now,
      },
    ],
    agentTrace: [
      ...escalatedComplaint.agentTrace,
      {
        agent: "Resolution Verification Agent",
        decision: "Resolution rejected and complaint reopened",
        confidence: 0.92,
        detail:
          "Citizen feedback indicates that the closure proof was insufficient or the issue still persists.",
      },
    ],
  };

  return appendNotificationAudit(
    reopenedComplaint,
    createNotificationAuditItem({
      event: "citizen_reopen_alert",
      recipientRole: "GCC supervisor desk",
      recipient: getMunicipalRoutingTarget(reopenedComplaint).to,
      channel: "portal",
      status: "queued",
      provider: "citizen-portal",
      message: `Citizen rejected closure for ${reopenedComplaint.id}; complaint reopened for field review.`,
      at: now,
    })
  );
}

export function addOfficerClosureProof(
  complaint: Complaint,
  closureNote: string,
  closureImageUrl?: string
): Complaint {
  const now = new Date().toISOString();

  const closedComplaint: Complaint = {
    ...complaint,
    status: "Resolved",
    closureNote: closureNote.trim(),
    closureImageUrl: closureImageUrl?.trim(),
    resolvedAt: now,
    updatedAt: now,
    statusHistory: [
      ...complaint.statusHistory,
      {
        status: "Resolved",
        note:
          closureNote.trim() ||
          "Officer marked the civic issue as resolved with closure proof.",
        by: "Field Officer",
        at: now,
      },
    ],
    agentTrace: [
      ...complaint.agentTrace,
      {
        agent: "Resolution Verification Agent",
        decision: "Officer closure proof submitted",
        confidence: 0.9,
        detail:
          "The field officer submitted closure proof. Citizen verification is now required before final closure.",
      },
    ],
  };

  return appendNotificationAudit(
    closedComplaint,
    createNotificationAuditItem({
      event: "closure_verification_request",
      recipientRole: "Citizen",
      recipient: closedComplaint.citizenContact,
      channel: "portal",
      status: "queued",
      provider: "local-demo",
      message: `Closure proof submitted for ${closedComplaint.id}; citizen verification requested.`,
      at: now,
    })
  );
}
