export type IssueType =
  | "solid_waste_management"
  | "water_leakage"
  | "streetlight_fault"
  | "road_pothole"
  | "open_manhole"
  | "drainage_overflow"
  | "traffic_signal_fault"
  | "illegal_dumping"
  | "other";

export type Priority = "Low" | "Medium" | "High" | "Critical";

export type ComplaintStatus =
  | "Reported"
  | "Assigned"
  | "In Progress"
  | "Inspection Scheduled"
  | "Resolved"
  | "Citizen Verified"
  | "Closed";

export type SlaState = "safe" | "at_risk" | "breached" | "completed";

export interface ComplaintInput {
  citizenName: string;
  citizenContact: string;
  description: string;
  locationText: string;
  imageHint?: string;
  imageUrl?: string;
  latitude?: number;
longitude?: number;
locationAccuracy?: number;
locationSource?: "manual" | "device";
  
}

export interface AgentTraceItem {
  agent: string;
  decision: string;
  confidence: number;
  detail: string;
}

export interface StatusUpdate {
  status: ComplaintStatus;
  note: string;
  by: string;
  at: string;
}

export interface Complaint {
  id: string;
  title: string;

  citizenName: string;
  citizenContact: string;
  description: string;
  imageHint?: string;
  imageUrl?: string;
  closureNote?: string;
  closureImageUrl?: string;
  resolvedAt?: string;

  issueType: IssueType;
  issueLabel: string;
  urgencySignals: string[];

  locationText: string;
  ward: string;
  municipality: string;
  latitude: number;
  longitude: number;
  locationSource?: "manual" | "device";
  locationAccuracy?: number;

  departmentId: string;
  departmentName: string;

  severityScore: number;
  priority: Priority;

  status: ComplaintStatus;
  slaHours: number;
  verificationStatus?: "pending" | "verified" | "reopened";
  slaDeadline: string;

  duplicateCount: number;
  clusterId: string;

  escalationLevel: number;
  escalatedTo?: string;

  createdAt: string;
  updatedAt: string;

  statusHistory: StatusUpdate[];
  agentTrace: AgentTraceItem[];
}

export interface Department {
  id: string;
  name: string;
  handles: IssueType[];
  supervisor: string;
  escalationOfficer: string;
}

export interface WardLocation {
  key: string;
  ward: string;
  municipality: string;
  latitude: number;
  longitude: number;
}

export interface DepartmentReport {
  department: string;
  total: number;
  resolved: number;
  pending: number;
  slaBreached: number;
  efficiencyScore: number;
}

export interface WardReport {
  ward: string;
  total: number;
  critical: number;
  pending: number;
}

export interface TransparencyReport {
  generatedAt: string;
  totalComplaints: number;
  resolvedComplaints: number;
  pendingComplaints: number;
  criticalComplaints: number;
  escalatedComplaints: number;
  slaBreachedComplaints: number;
  slaComplianceRate: number;
  averageResolutionHours: number;
  topIssues: Array<{
    label: string;
    count: number;
  }>;
  wardReports: WardReport[];
  departmentReports: DepartmentReport[];
  recommendations: string[];
}

export type DashboardView =
  | "overview"
  | "citizen"
  | "admin"
  | "officer"
  | "supervisor"
  | "intelligence"
  | "governance";


export interface SystemHealth {
  supabaseConfigured: boolean;
  llmConfigured: boolean;
  llmProvider: "openai" | "anthropic" | "none";
  databaseMode: "supabase-ready" | "local-fallback";
  checkedAt: string;
}