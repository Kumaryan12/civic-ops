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

export interface AiComplaintAnalysis {
  issueType: IssueType;
  issueLabel: string;
  summary: string;
  urgencySignals: string[];
  riskFactors: string[];
  reasoning: string;
  confidence: number;
}

export interface AgentTraceItem {
  agent: string;
  decision: string;
  confidence: number;
  detail: string;
}

export interface ImageAnalysisResult {
  detectedIssueType: IssueType | null;
  confidence: number;
  evidence: string[];
  provider: "openai-vision" | "heuristic-fallback" | "not-provided";
}

export interface WorkOrderGuidance {
  taskTitle: string;
  requiredAction: string;
  safetyProtocol: string;
  checklist: string[];
  closureProof: string[];
  verificationRule: string;
  source: "llm" | "template";
}

export interface StatusUpdate {
  status: ComplaintStatus;
  note: string;
  by: string;
  at: string;
}

export type NotificationChannel =
  | "portal"
  | "console"
  | "phone"
  | "whatsapp"
  | "email"
  | "sms";

export interface NotificationAuditItem {
  id: string;
  event:
    | "citizen_acknowledgement"
    | "department_assignment"
    | "escalation_alert"
    | "closure_verification_request"
    | "citizen_resolution_confirmed"
    | "citizen_reopen_alert";
  recipientRole: string;
  recipient: string;
  channel: NotificationChannel;
  status: "sent" | "queued" | "manual" | "failed";
  provider: string;
  message: string;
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
  imageAnalysis?: ImageAnalysisResult;
  workOrder?: WorkOrderGuidance;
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
  notificationAudit?: NotificationAuditItem[];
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
  zone?: string;
  municipalInbox?: string;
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
  llmProvider: "openai" | "anthropic" | "groq" | "none";
  databaseMode: "supabase-ready" | "local-fallback";
  checkedAt: string;
}
