import type { Complaint, Department, IssueType, WardLocation } from "@/types";

export const ISSUE_LABELS: Record<IssueType, string> = {
  solid_waste_management: "Solid Waste Management",
  water_leakage: "Water Leakage",
  streetlight_fault: "Streetlight Fault",
  road_pothole: "Road Pothole",
  open_manhole: "Open Manhole",
  drainage_overflow: "Drainage Overflow",
  traffic_signal_fault: "Traffic Signal Fault",
  illegal_dumping: "Illegal Dumping",
  other: "Other Civic Issue",
};

export const SLA_HOURS: Record<IssueType, number> = {
  open_manhole: 6,
  water_leakage: 24,
  drainage_overflow: 24,
  traffic_signal_fault: 24,
  solid_waste_management: 48,
  streetlight_fault: 72,
  illegal_dumping: 72,
  road_pothole: 120,
  other: 72,
};

export const DEPARTMENTS: Department[] = [
  {
    id: "sanitation",
    name: "Municipal Sanitation Unit",
    handles: ["solid_waste_management", "illegal_dumping"],
    supervisor: "Sanitation Supervisor",
    escalationOfficer: "Zone Health Officer",
  },
  {
    id: "water",
    name: "Water Supply Board",
    handles: ["water_leakage"],
    supervisor: "Water Works Supervisor",
    escalationOfficer: "Assistant Engineer - Water",
  },
  {
    id: "electrical",
    name: "Electrical Maintenance Department",
    handles: ["streetlight_fault", "traffic_signal_fault"],
    supervisor: "Electrical Field Supervisor",
    escalationOfficer: "Electrical Executive Engineer",
  },
  {
    id: "public_works",
    name: "Public Works Department",
    handles: ["road_pothole", "open_manhole"],
    supervisor: "PWD Ward Supervisor",
    escalationOfficer: "PWD Executive Engineer",
  },
  {
    id: "drainage",
    name: "Drainage & Stormwater Department",
    handles: ["drainage_overflow"],
    supervisor: "Drainage Supervisor",
    escalationOfficer: "Stormwater Zonal Officer",
  },
  {
    id: "general",
    name: "Municipal Civic Response Cell",
    handles: ["other"],
    supervisor: "Civic Response Supervisor",
    escalationOfficer: "Municipal Nodal Officer",
  },
];

export const WARD_LOCATIONS: WardLocation[] = [
  {
    key: "sector 14",
    ward: "Ward 14",
    municipality: "North Zone Municipality",
    latitude: 28.4712,
    longitude: 77.0461,
  },
  {
    key: "sector 9",
    ward: "Ward 9",
    municipality: "East Zone Municipality",
    latitude: 28.4595,
    longitude: 77.0311,
  },
  {
    key: "main road",
    ward: "Ward 3",
    municipality: "Central Municipality",
    latitude: 28.4659,
    longitude: 77.0387,
  },
  {
    key: "market",
    ward: "Ward 14",
    municipality: "North Zone Municipality",
    latitude: 28.4721,
    longitude: 77.0476,
  },
  {
    key: "temple",
    ward: "Ward 9",
    municipality: "East Zone Municipality",
    latitude: 28.4588,
    longitude: 77.0304,
  },
  {
    key: "school",
    ward: "Ward 3",
    municipality: "Central Municipality",
    latitude: 28.4668,
    longitude: 77.0398,
  },
];

function isoHoursAgo(hours: number) {
  return new Date(Date.now() - hours * 60 * 60 * 1000).toISOString();
}

function isoHoursFromNow(hours: number) {
  return new Date(Date.now() + hours * 60 * 60 * 1000).toISOString();
}

export function getSeedComplaints(): Complaint[] {
  return [
    {
      id: "CMP-1001",
      title: "Garbage accumulation near Sector 14 market",
      citizenName: "Demo Citizen",
      citizenContact: "9999999999",
      description:
        "Garbage has not been collected near Sector 14 market for 5 days. Bad smell is spreading.",
      issueType: "solid_waste_management",
      issueLabel: ISSUE_LABELS.solid_waste_management,
      urgencySignals: ["public health risk", "delay reported"],
      locationText: "Sector 14 market",
      ward: "Ward 14",
      municipality: "North Zone Municipality",
      latitude: 28.4721,
      longitude: 77.0476,
      departmentId: "sanitation",
      departmentName: "Municipal Sanitation Unit",
      severityScore: 68,
      priority: "Medium",
      status: "Assigned",
      slaHours: 48,
      slaDeadline: isoHoursFromNow(15),
      duplicateCount: 12,
      clusterId: "CL-WARD14-WASTE",
      escalationLevel: 0,
      createdAt: isoHoursAgo(33),
      updatedAt: isoHoursAgo(31),
      statusHistory: [
        {
          status: "Reported",
          note: "Complaint registered by citizen.",
          by: "Citizen Portal",
          at: isoHoursAgo(33),
        },
        {
          status: "Assigned",
          note: "Assigned to Municipal Sanitation Unit.",
          by: "Routing Agent",
          at: isoHoursAgo(31),
        },
      ],
      agentTrace: [
        {
          agent: "Complaint Understanding Agent",
          decision: "Detected solid waste issue",
          confidence: 0.94,
          detail: "Keywords found: garbage, not collected, bad smell.",
        },
        {
          agent: "Duplicate Detection Agent",
          decision: "Merged with active civic incident",
          confidence: 0.88,
          detail: "12 similar complaints found in Ward 14.",
        },
      ],
    },
    {
      id: "CMP-1002",
      title: "Open manhole near school main road",
      citizenName: "Demo Citizen",
      citizenContact: "9999999999",
      description:
        "Open manhole on the main road near school. Vehicles are passing very close to it.",
      issueType: "open_manhole",
      issueLabel: ISSUE_LABELS.open_manhole,
      urgencySignals: ["safety hazard", "school zone", "traffic risk"],
      locationText: "Main road near school",
      ward: "Ward 3",
      municipality: "Central Municipality",
      latitude: 28.4668,
      longitude: 77.0398,
      departmentId: "public_works",
      departmentName: "Public Works Department",
      severityScore: 94,
      priority: "Critical",
      status: "In Progress",
      slaHours: 6,
      slaDeadline: isoHoursAgo(1),
      duplicateCount: 3,
      clusterId: "CL-WARD3-MANHOLE",
      escalationLevel: 1,
      escalatedTo: "PWD Ward Supervisor",
      createdAt: isoHoursAgo(8),
      updatedAt: isoHoursAgo(2),
      statusHistory: [
        {
          status: "Reported",
          note: "Critical hazard complaint registered.",
          by: "Citizen Portal",
          at: isoHoursAgo(8),
        },
        {
          status: "Assigned",
          note: "Emergency SLA applied.",
          by: "SLA Agent",
          at: isoHoursAgo(8),
        },
        {
          status: "In Progress",
          note: "Field team dispatched.",
          by: "Admin Officer",
          at: isoHoursAgo(2),
        },
      ],
      agentTrace: [
        {
          agent: "Priority & Severity Agent",
          decision: "Marked as Critical",
          confidence: 0.96,
          detail: "Open manhole near school creates immediate safety risk.",
        },
        {
          agent: "Escalation Agent",
          decision: "Escalation triggered",
          confidence: 0.91,
          detail: "SLA deadline crossed for a critical issue.",
        },
      ],
    },
    {
      id: "CMP-1003",
      title: "Streetlight not working near Sector 9 temple",
      citizenName: "Demo Citizen",
      citizenContact: "9999999999",
      description:
        "Streetlight not working near Sector 9 temple. The area becomes dark after evening.",
      issueType: "streetlight_fault",
      issueLabel: ISSUE_LABELS.streetlight_fault,
      urgencySignals: ["night safety concern"],
      locationText: "Sector 9 temple",
      ward: "Ward 9",
      municipality: "East Zone Municipality",
      latitude: 28.4588,
      longitude: 77.0304,
      departmentId: "electrical",
      departmentName: "Electrical Maintenance Department",
      severityScore: 52,
      priority: "Medium",
      status: "Inspection Scheduled",
      slaHours: 72,
      slaDeadline: isoHoursFromNow(38),
      duplicateCount: 2,
      clusterId: "CL-WARD9-STREETLIGHT",
      escalationLevel: 0,
      createdAt: isoHoursAgo(34),
      updatedAt: isoHoursAgo(5),
      statusHistory: [
        {
          status: "Reported",
          note: "Complaint registered.",
          by: "Citizen Portal",
          at: isoHoursAgo(34),
        },
        {
          status: "Inspection Scheduled",
          note: "Electrical inspection scheduled.",
          by: "Admin Officer",
          at: isoHoursAgo(5),
        },
      ],
      agentTrace: [
        {
          agent: "Department Routing Agent",
          decision: "Routed to Electrical Department",
          confidence: 0.93,
          detail: "Streetlight complaints are handled by electrical maintenance.",
        },
      ],
    },
  ];
}