import type {
  Complaint,
  Department,
  IssueType,
  NotificationAuditItem,
  WardLocation,
} from "@/types";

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

// Demo Chennai ward/zone reference points. Production should replace this with
// official GCC ward boundary polygons or a municipal GIS lookup service.
export const WARD_LOCATIONS: WardLocation[] = [
  {
    key: "t nagar",
    ward: "Ward 133 - T. Nagar",
    municipality: "Greater Chennai Corporation - Zone 10 Kodambakkam",
    latitude: 13.0418,
    longitude: 80.2341,
    zone: "Zone 10 Kodambakkam",
    municipalInbox: "zone10.kodambakkam@gcc.demo",
  },
  {
    key: "mylapore",
    ward: "Ward 125 - Mylapore",
    municipality: "Greater Chennai Corporation - Zone 9 Teynampet",
    latitude: 13.0339,
    longitude: 80.2697,
    zone: "Zone 9 Teynampet",
    municipalInbox: "zone9.teynampet@gcc.demo",
  },
  {
    key: "adyar",
    ward: "Ward 174 - Adyar",
    municipality: "Greater Chennai Corporation - Zone 13 Adyar",
    latitude: 13.0067,
    longitude: 80.2578,
    zone: "Zone 13 Adyar",
    municipalInbox: "zone13.adyar@gcc.demo",
  },
  {
    key: "velachery",
    ward: "Ward 179 - Velachery",
    municipality: "Greater Chennai Corporation - Zone 13 Adyar",
    latitude: 12.9815,
    longitude: 80.218,
    zone: "Zone 13 Adyar",
    municipalInbox: "zone13.adyar@gcc.demo",
  },
  {
    key: "anna nagar",
    ward: "Ward 102 - Anna Nagar",
    municipality: "Greater Chennai Corporation - Zone 8 Anna Nagar",
    latitude: 13.085,
    longitude: 80.2101,
    zone: "Zone 8 Anna Nagar",
    municipalInbox: "zone8.annanagar@gcc.demo",
  },
  {
    key: "royapuram",
    ward: "Ward 57 - Royapuram",
    municipality: "Greater Chennai Corporation - Zone 5 Royapuram",
    latitude: 13.1041,
    longitude: 80.2936,
    zone: "Zone 5 Royapuram",
    municipalInbox: "zone5.royapuram@gcc.demo",
  },
  {
    key: "tambaram road",
    ward: "Ward 162 - Alandur",
    municipality: "Greater Chennai Corporation - Zone 12 Alandur",
    latitude: 13.0025,
    longitude: 80.2006,
    zone: "Zone 12 Alandur",
    municipalInbox: "zone12.alandur@gcc.demo",
  },
  {
    key: "sholinganallur",
    ward: "Ward 198 - Sholinganallur",
    municipality: "Greater Chennai Corporation - Zone 15 Sholinganallur",
    latitude: 12.901,
    longitude: 80.2279,
    zone: "Zone 15 Sholinganallur",
    municipalInbox: "zone15.sholinganallur@gcc.demo",
  },
];

function isoHoursAgo(hours: number) {
  return new Date(Date.now() - hours * 60 * 60 * 1000).toISOString();
}

function isoHoursFromNow(hours: number) {
  return new Date(Date.now() + hours * 60 * 60 * 1000).toISOString();
}

function seedNotificationAudit({
  complaintId,
  citizenContact,
  ward,
  zone,
  department,
  issueLabel,
  hoursAgo,
  escalatedTo,
}: {
  complaintId: string;
  citizenContact: string;
  ward: string;
  zone: string;
  department: string;
  issueLabel: string;
  hoursAgo: number;
  escalatedTo?: string;
}): NotificationAuditItem[] {
  const registeredAt = isoHoursAgo(hoursAgo);
  const assignedAt = isoHoursAgo(Math.max(0, hoursAgo - 1));
  const audit: NotificationAuditItem[] = [
    {
      id: `${complaintId}-NTF-CITIZEN`,
      event: "citizen_acknowledgement",
      recipientRole: "Citizen",
      recipient: citizenContact,
      channel: "console",
      status: "sent",
      provider: "console-stub",
      message: `Citizen acknowledgement sent for ${complaintId}.`,
      at: registeredAt,
    },
    {
      id: `${complaintId}-NTF-ASSIGNMENT`,
      event: "department_assignment",
      recipientRole: "GCC zone routing desk",
      recipient: `dispatch.${department.toLowerCase().replace(/[^a-z0-9]+/g, ".")}@gcc.demo`,
      channel: "console",
      status: "sent",
      provider: "console-stub",
      message: `${issueLabel} assigned to ${department} for ${ward}, ${zone}.`,
      at: assignedAt,
    },
  ];

  if (escalatedTo) {
    audit.push({
      id: `${complaintId}-NTF-ESCALATION`,
      event: "escalation_alert",
      recipientRole: escalatedTo,
      recipient: `supervisor.${zone.toLowerCase().replace(/[^a-z0-9]+/g, ".")}@gcc.demo`,
      channel: "console",
      status: "sent",
      provider: "console-stub",
      message: `Escalation alert sent for ${complaintId} to ${zone}.`,
      at: isoHoursAgo(Math.max(0, hoursAgo - 6)),
    });
  }

  return audit;
}

export function getSeedComplaints(): Complaint[] {
  return [
    {
      id: "CMP-1001",
      title: "Garbage accumulation near T. Nagar market",
      citizenName: "Demo Citizen",
      citizenContact: "9999999999",
      description:
        "Garbage has not been collected near T. Nagar market for 5 days. Bad smell is spreading.",
      issueType: "solid_waste_management",
      issueLabel: ISSUE_LABELS.solid_waste_management,
      urgencySignals: ["public health risk", "delay reported"],
      locationText: "T. Nagar market",
      ward: "Ward 133 - T. Nagar",
      municipality: "Greater Chennai Corporation - Zone 10 Kodambakkam",
      latitude: 13.0418,
      longitude: 80.2341,
      departmentId: "sanitation",
      departmentName: "Municipal Sanitation Unit",
      severityScore: 68,
      priority: "Medium",
      status: "Assigned",
      slaHours: 48,
      slaDeadline: isoHoursFromNow(15),
      duplicateCount: 12,
      clusterId: "CL-WARD133-WASTE",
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
          detail: "12 similar complaints found in Ward 133 - T. Nagar.",
        },
      ],
      notificationAudit: seedNotificationAudit({
        complaintId: "CMP-1001",
        citizenContact: "9999999999",
        ward: "Ward 133 - T. Nagar",
        zone: "Zone 10 Kodambakkam",
        department: "Municipal Sanitation Unit",
        issueLabel: ISSUE_LABELS.solid_waste_management,
        hoursAgo: 33,
      }),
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
      locationText: "Adyar main road near school",
      ward: "Ward 174 - Adyar",
      municipality: "Greater Chennai Corporation - Zone 13 Adyar",
      latitude: 13.0067,
      longitude: 80.2578,
      departmentId: "public_works",
      departmentName: "Public Works Department",
      severityScore: 94,
      priority: "Critical",
      status: "In Progress",
      slaHours: 6,
      slaDeadline: isoHoursAgo(1),
      duplicateCount: 3,
      clusterId: "CL-WARD174-MANHOLE",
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
      notificationAudit: seedNotificationAudit({
        complaintId: "CMP-1002",
        citizenContact: "9999999999",
        ward: "Ward 174 - Adyar",
        zone: "Zone 13 Adyar",
        department: "Public Works Department",
        issueLabel: ISSUE_LABELS.open_manhole,
        hoursAgo: 8,
        escalatedTo: "PWD Ward Supervisor",
      }),
    },
    {
      id: "CMP-1003",
      title: "Streetlight not working near Mylapore temple",
      citizenName: "Demo Citizen",
      citizenContact: "9999999999",
      description:
        "Streetlight not working near Mylapore temple. The area becomes dark after evening.",
      issueType: "streetlight_fault",
      issueLabel: ISSUE_LABELS.streetlight_fault,
      urgencySignals: ["night safety concern"],
      locationText: "Mylapore temple",
      ward: "Ward 125 - Mylapore",
      municipality: "Greater Chennai Corporation - Zone 9 Teynampet",
      latitude: 13.0339,
      longitude: 80.2697,
      departmentId: "electrical",
      departmentName: "Electrical Maintenance Department",
      severityScore: 52,
      priority: "Medium",
      status: "Inspection Scheduled",
      slaHours: 72,
      slaDeadline: isoHoursFromNow(38),
      duplicateCount: 2,
      clusterId: "CL-WARD125-STREETLIGHT",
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
      notificationAudit: seedNotificationAudit({
        complaintId: "CMP-1003",
        citizenContact: "9999999999",
        ward: "Ward 125 - Mylapore",
        zone: "Zone 9 Teynampet",
        department: "Electrical Maintenance Department",
        issueLabel: ISSUE_LABELS.streetlight_fault,
        hoursAgo: 10,
      }),
    },
  ];
}
