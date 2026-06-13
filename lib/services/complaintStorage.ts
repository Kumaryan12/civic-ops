import type { Complaint } from "@/types";
import {
  createSupabaseServiceClient,
  isSupabaseServerConfigured,
} from "@/lib/supabase/server";

function toNumber(value: unknown, fallback = 0) {
  if (typeof value === "number") return value;
  if (typeof value === "string") return Number(value);
  return fallback;
}

type ComplaintRow = {
  id: string;
  public_id: string;
  citizen_name: string | null;
  citizen_contact: string | null;
  title: string;
  description: string;
  image_url: string | null;
  image_hint: string | null;
  issue_type: Complaint["issueType"];
  issue_label: string;
  urgency_signals: string[] | null;
  location_text: string;
  ward_name: string;
  municipality: string;
  latitude: number | string;
  longitude: number | string;
  department_name: string;
  severity_score: number;
  priority: Complaint["priority"];
  status: Complaint["status"];
  verification_status: "pending" | "verified" | "reopened";
  sla_hours: number;
  sla_deadline: string;
  duplicate_count: number;
  cluster_id: string;
  escalation_level: number;
  escalated_to: string | null;
  created_at: string;
  updated_at: string;
};

type ComplaintUpdateRow = {
  status: Complaint["status"];
  note: string;
  actor_label: string;
  created_at: string;
};

type AgentTraceRow = {
  agent_name: string;
  decision: string;
  confidence: number;
  detail: string;
  created_at: string;
};

function rowToComplaint(
  row: ComplaintRow,
  updates: ComplaintUpdateRow[] = [],
  traces: AgentTraceRow[] = []
): Complaint {
  return {
    id: row.public_id,
    title: row.title,

    citizenName: row.citizen_name ?? "Anonymous Citizen",
    citizenContact: row.citizen_contact ?? "Not provided",
    description: row.description,
    imageHint: row.image_hint ?? undefined,
    imageUrl: row.image_url ?? undefined,

    issueType: row.issue_type,
    issueLabel: row.issue_label,
    urgencySignals: row.urgency_signals ?? [],

    locationText: row.location_text,
    ward: row.ward_name,
    municipality: row.municipality,
    latitude: toNumber(row.latitude),
    longitude: toNumber(row.longitude),

    departmentId: "",
    departmentName: row.department_name,

    severityScore: row.severity_score,
    priority: row.priority,

    status: row.status,
    verificationStatus: row.verification_status,

    slaHours: row.sla_hours,
    slaDeadline: row.sla_deadline,

    duplicateCount: row.duplicate_count,
    clusterId: row.cluster_id,

    escalationLevel: row.escalation_level,
    escalatedTo: row.escalated_to ?? undefined,

    createdAt: row.created_at,
    updatedAt: row.updated_at,

    statusHistory: updates.map((update) => ({
      status: update.status,
      note: update.note,
      by: update.actor_label,
      at: update.created_at,
    })),

    agentTrace: traces.map((trace) => ({
      agent: trace.agent_name,
      decision: trace.decision,
      confidence: trace.confidence,
      detail: trace.detail,
    })),
  };
}

export async function getComplaintsFromSupabase() {
  if (!isSupabaseServerConfigured()) {
    return null;
  }

  const supabase = createSupabaseServiceClient();

  const { data: rows, error } = await supabase
    .from("complaints")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) {
    throw new Error(`Failed to fetch complaints: ${error.message}`);
  }

  if (!rows || rows.length === 0) {
    return [];
  }

  const complaintIds = rows.map((row) => row.id);

  const [{ data: updates }, { data: traces }] = await Promise.all([
    supabase
      .from("complaint_updates")
      .select("complaint_id,status,note,actor_label,created_at")
      .in("complaint_id", complaintIds)
      .order("created_at", { ascending: true }),

    supabase
      .from("agent_traces")
      .select("complaint_id,agent_name,decision,confidence,detail,created_at")
      .in("complaint_id", complaintIds)
      .order("created_at", { ascending: true }),
  ]);

  return rows.map((row) => {
    const complaintUpdates =
      updates?.filter((update) => update.complaint_id === row.id) ?? [];

    const complaintTraces =
      traces?.filter((trace) => trace.complaint_id === row.id) ?? [];

    return rowToComplaint(row as ComplaintRow, complaintUpdates, complaintTraces);
  });
}

export async function saveComplaintToSupabase(complaint: Complaint) {
  if (!isSupabaseServerConfigured()) {
    return null;
  }

  const supabase = createSupabaseServiceClient();

  const { data: insertedComplaint, error: complaintError } = await supabase
    .from("complaints")
    .insert({
      public_id: complaint.id,
      citizen_name: complaint.citizenName,
      citizen_contact: complaint.citizenContact,
      title: complaint.title,
      description: complaint.description,
      image_url: complaint.imageUrl ?? null,
      image_hint: complaint.imageHint ?? null,
      issue_type: complaint.issueType,
      issue_label: complaint.issueLabel,
      urgency_signals: complaint.urgencySignals,
      location_text: complaint.locationText,
      ward_name: complaint.ward,
      municipality: complaint.municipality,
      latitude: complaint.latitude,
      longitude: complaint.longitude,
      department_name: complaint.departmentName,
      severity_score: complaint.severityScore,
      priority: complaint.priority,
      status: complaint.status,
      verification_status: complaint.verificationStatus ?? "pending",
      sla_hours: complaint.slaHours,
      sla_deadline: complaint.slaDeadline,
      duplicate_count: complaint.duplicateCount,
      cluster_id: complaint.clusterId,
      escalation_level: complaint.escalationLevel,
      escalated_to: complaint.escalatedTo ?? null,
      created_at: complaint.createdAt,
      updated_at: complaint.updatedAt,
    })
    .select("id")
    .single();

  if (complaintError) {
    throw new Error(`Failed to save complaint: ${complaintError.message}`);
  }

  const databaseComplaintId = insertedComplaint.id as string;

  if (complaint.statusHistory.length > 0) {
    const { error: updatesError } = await supabase
      .from("complaint_updates")
      .insert(
        complaint.statusHistory.map((update) => ({
          complaint_id: databaseComplaintId,
          status: update.status,
          note: update.note,
          actor_label: update.by,
          created_at: update.at,
        }))
      );

    if (updatesError) {
      throw new Error(`Failed to save complaint updates: ${updatesError.message}`);
    }
  }

  if (complaint.agentTrace.length > 0) {
    const { error: tracesError } = await supabase.from("agent_traces").insert(
      complaint.agentTrace.map((trace) => ({
        complaint_id: databaseComplaintId,
        agent_name: trace.agent,
        decision: trace.decision,
        confidence: trace.confidence,
        detail: trace.detail,
      }))
    );

    if (tracesError) {
      throw new Error(`Failed to save agent traces: ${tracesError.message}`);
    }
  }

  return databaseComplaintId;
}
export async function updateComplaintInSupabase(complaint: Complaint) {
  if (!isSupabaseServerConfigured()) {
    return null;
  }

  const supabase = createSupabaseServiceClient();

  const { data: existingComplaint, error: findError } = await supabase
    .from("complaints")
    .select("id")
    .eq("public_id", complaint.id)
    .single();

  if (findError || !existingComplaint) {
    throw new Error(
      `Could not find complaint ${complaint.id}: ${
        findError?.message ?? "Not found"
      }`
    );
  }

  const databaseComplaintId = existingComplaint.id as string;

  const { error: updateError } = await supabase
    .from("complaints")
    .update({
      title: complaint.title,
      citizen_name: complaint.citizenName,
      citizen_contact: complaint.citizenContact,
      description: complaint.description,
      image_url: complaint.imageUrl ?? null,
      image_hint: complaint.imageHint ?? null,
      issue_type: complaint.issueType,
      issue_label: complaint.issueLabel,
      urgency_signals: complaint.urgencySignals,
      location_text: complaint.locationText,
      ward_name: complaint.ward,
      municipality: complaint.municipality,
      latitude: complaint.latitude,
      longitude: complaint.longitude,
      department_name: complaint.departmentName,
      severity_score: complaint.severityScore,
      priority: complaint.priority,
      status: complaint.status,
      verification_status: complaint.verificationStatus ?? "pending",
      sla_hours: complaint.slaHours,
      sla_deadline: complaint.slaDeadline,
      duplicate_count: complaint.duplicateCount,
      cluster_id: complaint.clusterId,
      escalation_level: complaint.escalationLevel,
      escalated_to: complaint.escalatedTo ?? null,
      updated_at: complaint.updatedAt,
    })
    .eq("id", databaseComplaintId);

  if (updateError) {
    throw new Error(`Failed to update complaint: ${updateError.message}`);
  }

  await supabase
    .from("complaint_updates")
    .delete()
    .eq("complaint_id", databaseComplaintId);

  await supabase
    .from("agent_traces")
    .delete()
    .eq("complaint_id", databaseComplaintId);

  if (complaint.statusHistory.length > 0) {
    const { error: updatesError } = await supabase
      .from("complaint_updates")
      .insert(
        complaint.statusHistory.map((update) => ({
          complaint_id: databaseComplaintId,
          status: update.status,
          note: update.note,
          actor_label: update.by,
          created_at: update.at,
        }))
      );

    if (updatesError) {
      throw new Error(`Failed to update status history: ${updatesError.message}`);
    }
  }

  if (complaint.agentTrace.length > 0) {
    const { error: tracesError } = await supabase.from("agent_traces").insert(
      complaint.agentTrace.map((trace) => ({
        complaint_id: databaseComplaintId,
        agent_name: trace.agent,
        decision: trace.decision,
        confidence: trace.confidence,
        detail: trace.detail,
      }))
    );

    if (tracesError) {
      throw new Error(`Failed to update agent traces: ${tracesError.message}`);
    }
  }

  return databaseComplaintId;
}