import type { Complaint, IssueType } from "@/types";

export interface FieldOfficerProfile {
  id: string;
  name: string;
  roleTitle: string;
  departmentId: string;
  departmentName: string;
  handlesIssueTypes: IssueType[];
}

export const FIELD_OFFICERS: FieldOfficerProfile[] = [
  {
    id: "sanitation-officer",
    name: "Sanitation Field Team",
    roleTitle: "Sanitation Field Team",
    departmentId: "sanitation",
    departmentName: "Municipal Sanitation Unit",
    handlesIssueTypes: ["solid_waste_management", "illegal_dumping"],
  },
  {
    id: "electrical-officer",
    name: "Electrical Maintenance Officer",
    roleTitle: "Electrical Maintenance Officer",
    departmentId: "electrical",
    departmentName: "Electrical Maintenance Department",
    handlesIssueTypes: ["streetlight_fault", "traffic_signal_fault"],
  },
  {
    id: "public-works-officer",
    name: "Public Works Field Engineer",
    roleTitle: "Public Works Field Engineer",
    departmentId: "public_works",
    departmentName: "Public Works Department",
    handlesIssueTypes: ["road_pothole", "open_manhole"],
  },
  {
    id: "water-officer",
    name: "Water Supply Field Officer",
    roleTitle: "Water Supply Field Officer",
    departmentId: "water",
    departmentName: "Water Supply Board",
    handlesIssueTypes: ["water_leakage"],
  },
  {
    id: "drainage-officer",
    name: "Drainage Response Team",
    roleTitle: "Drainage Response Team",
    departmentId: "drainage",
    departmentName: "Drainage & Stormwater Department",
    handlesIssueTypes: ["drainage_overflow"],
  },
  {
    id: "general-officer",
    name: "General Civic Response Officer",
    roleTitle: "General Civic Response Officer",
    departmentId: "general",
    departmentName: "Municipal Civic Response Cell",
    handlesIssueTypes: ["other"],
  },
];

export function getOfficerById(id: string) {
  return FIELD_OFFICERS.find((officer) => officer.id === id) ?? null;
}

export function getOfficerForComplaint(complaint: Complaint) {
  return (
    FIELD_OFFICERS.find((officer) => {
      return (
        complaint.departmentId === officer.departmentId ||
        complaint.departmentName === officer.departmentName ||
        officer.handlesIssueTypes.includes(complaint.issueType)
      );
    }) ?? null
  );
}

export function getComplaintsForOfficer(
  complaints: Complaint[],
  officerId: string
) {
  const officer = getOfficerById(officerId);

  if (!officer) return [];

  return complaints.filter((complaint) => {
    return (
      complaint.departmentId === officer.departmentId ||
      complaint.departmentName === officer.departmentName ||
      officer.handlesIssueTypes.includes(complaint.issueType)
    );
  });
}
