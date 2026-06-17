import { NextResponse } from "next/server";
import type { Complaint } from "@/types";
import { escalateComplaint } from "@/lib/agents";
import { updateComplaintInSupabase } from "@/lib/services/complaintStorage";
import { sendEscalationAlert } from "@/lib/services/notificationService";
import { getMunicipalRoutingTarget } from "@/lib/services/municipalRouting";
import {
  appendNotificationAudit,
  createNotificationAuditItem,
} from "@/lib/services/notificationAudit";
import { isSupabaseServerConfigured } from "@/lib/supabase/server";

interface RouteContext {
  params: {
    id: string;
  };
}

export async function PATCH(request: Request, context: RouteContext) {
  try {
    const body = await request.json();

    if (!body.complaint) {
      return NextResponse.json(
        {
          success: false,
          message: "complaint is required.",
        },
        { status: 400 }
      );
    }

    const complaint = body.complaint as Complaint;

    if (complaint.id !== context.params.id) {
      return NextResponse.json(
        {
          success: false,
          message: "Complaint ID mismatch.",
        },
        { status: 400 }
      );
    }

    let updatedComplaint = escalateComplaint(complaint);

    const municipalTarget = getMunicipalRoutingTarget(updatedComplaint);

    const escalationDelivery = await sendEscalationAlert({
      to: municipalTarget.to,
      subject: `Escalation triggered: ${updatedComplaint.issueLabel}`,
      message: `${updatedComplaint.id} escalated to ${
        updatedComplaint.escalatedTo ?? "supervisor"
      } for ${municipalTarget.ward}, ${municipalTarget.zone}. Priority: ${
        updatedComplaint.priority
      }.`,
      metadata: {
        complaintId: updatedComplaint.id,
        escalationLevel: updatedComplaint.escalationLevel,
        escalatedTo: updatedComplaint.escalatedTo,
        ward: municipalTarget.ward,
        zone: municipalTarget.zone,
        municipality: municipalTarget.municipality,
        municipalInbox: municipalTarget.to,
        publicHelpline: municipalTarget.publicContact.phoneLabel,
        whatsapp: municipalTarget.publicContact.whatsappLabel,
      },
    });

    updatedComplaint = appendNotificationAudit(
      updatedComplaint,
      createNotificationAuditItem({
        event: "escalation_alert",
        recipientRole: updatedComplaint.escalatedTo ?? "GCC supervisor desk",
        recipient: municipalTarget.to,
        channel: "console",
        status: "sent",
        provider: escalationDelivery.provider,
        message: `Escalation alert sent for ${updatedComplaint.id} to ${municipalTarget.zone}.`,
      })
    );

    let databaseId: string | null = null;

    if (isSupabaseServerConfigured()) {
      databaseId = await updateComplaintInSupabase(updatedComplaint);
    }

    return NextResponse.json({
      success: true,
      mode: isSupabaseServerConfigured() ? "supabase" : "local",
      databaseId,
      complaint: updatedComplaint,
    });
  } catch (error) {
    console.error("[PATCH /api/complaints/[id]/escalate]", error);

    return NextResponse.json(
      {
        success: false,
        message:
          error instanceof Error
            ? error.message
            : "Failed to escalate complaint.",
      },
      { status: 500 }
    );
  }
}
