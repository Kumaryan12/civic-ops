import { NextResponse } from "next/server";
import type { Complaint, ComplaintInput } from "@/types";
import { classifyComplaintWithLlm } from "@/lib/agents/llmCivicClassifier";
import { runComplaintOrchestrator } from "@/lib/agents/orchestrator";
import {
  getComplaintsFromSupabase,
  saveComplaintToSupabase,
} from "@/lib/services/complaintStorage";
import {
  sendCitizenUpdate,
  sendOfficerAssignment,
} from "@/lib/services/notificationService";
import { getMunicipalRoutingTarget } from "@/lib/services/municipalRouting";
import {
  appendNotificationAudit,
  createNotificationAuditItem,
} from "@/lib/services/notificationAudit";
import { isSupabaseServerConfigured } from "@/lib/supabase/server";

type ProcessComplaintRequest = ComplaintInput & {
  existingComplaints?: Complaint[];
};

function isValidComplaintInput(value: unknown): value is ProcessComplaintRequest {
  if (!value || typeof value !== "object") return false;

  const input = value as Partial<ProcessComplaintRequest>;

  return (
    typeof input.description === "string" &&
    input.description.trim().length > 0 &&
    typeof input.locationText === "string"
  );
}

export async function POST(request: Request) {
  try {
    const body: unknown = await request.json();

    if (!isValidComplaintInput(body)) {
      return NextResponse.json(
        {
          success: false,
          message: "description is required.",
        },
        {
          status: 400,
        }
      );
    }

    let existingComplaints: Complaint[] = [];

    if (isSupabaseServerConfigured()) {
      existingComplaints = (await getComplaintsFromSupabase()) ?? [];
    } else if (Array.isArray(body.existingComplaints)) {
      existingComplaints = body.existingComplaints;
    }

    const complaintInput: ComplaintInput = {
      citizenName: body.citizenName ?? "",
      citizenContact: body.citizenContact ?? "",
      description: body.description,
      locationText: body.locationText,
      imageHint: body.imageHint ?? "",
      imageUrl: body.imageUrl ?? "",
      latitude: typeof body.latitude === "number" ? body.latitude : undefined,
      longitude: typeof body.longitude === "number" ? body.longitude : undefined,
      locationAccuracy:
        typeof body.locationAccuracy === "number"
          ? body.locationAccuracy
          : undefined,
      locationSource: body.locationSource === "device" ? "device" : "manual",
    };

    const aiAnalysis = await classifyComplaintWithLlm(complaintInput);

    const { complaint: orchestratedComplaint } = await runComplaintOrchestrator(
      complaintInput,
      existingComplaints,
      aiAnalysis
    );

    let complaint = orchestratedComplaint;
    let databaseId: string | null = null;

    const municipalTarget = getMunicipalRoutingTarget(complaint);

    const citizenDelivery = await sendCitizenUpdate({
      to: complaint.citizenContact,
      subject: `Complaint registered: ${complaint.id}`,
      message: `Your complaint has been registered for ${complaint.ward} and assigned to ${complaint.departmentName}. SLA: ${complaint.slaHours} hours.`,
      metadata: {
        complaintId: complaint.id,
        issueType: complaint.issueType,
        department: complaint.departmentName,
        ward: complaint.ward,
        municipality: complaint.municipality,
      },
    });

    const assignmentDelivery = await sendOfficerAssignment({
      to: municipalTarget.to,
      subject: `New Chennai work order: ${complaint.issueLabel}`,
      message: `${complaint.issueLabel} assigned to ${complaint.departmentName} for ${municipalTarget.ward}, ${municipalTarget.zone}. Priority: ${complaint.priority}.`,
      metadata: {
        complaintId: complaint.id,
        department: complaint.departmentName,
        priority: complaint.priority,
        ward: municipalTarget.ward,
        zone: municipalTarget.zone,
        municipality: municipalTarget.municipality,
        municipalInbox: municipalTarget.to,
        publicHelpline: municipalTarget.publicContact.phoneLabel,
        whatsapp: municipalTarget.publicContact.whatsappLabel,
      },
    });

    complaint = appendNotificationAudit(complaint, [
      createNotificationAuditItem({
        event: "citizen_acknowledgement",
        recipientRole: "Citizen",
        recipient: complaint.citizenContact,
        channel: "console",
        status: "sent",
        provider: citizenDelivery.provider,
        message: `Citizen acknowledgement sent for ${complaint.id}.`,
      }),
      createNotificationAuditItem({
        event: "department_assignment",
        recipientRole: "GCC zone routing desk",
        recipient: municipalTarget.to,
        channel: "console",
        status: "sent",
        provider: assignmentDelivery.provider,
        message: `${complaint.issueLabel} assigned to ${municipalTarget.ward}, ${municipalTarget.zone}.`,
      }),
    ]);

    if (isSupabaseServerConfigured()) {
      databaseId = await saveComplaintToSupabase(complaint);
    }

    return NextResponse.json({
      success: true,
      mode: isSupabaseServerConfigured() ? "supabase" : "local",
      databaseId,
      complaint,
    });
  } catch (error) {
    console.error("[POST /api/agent/process-complaint]", error);

    return NextResponse.json(
      {
        success: false,
        message:
          error instanceof Error
            ? error.message
            : "Failed to process complaint.",
      },
      {
        status: 500,
      }
    );
  }
}
