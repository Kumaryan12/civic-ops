import { NextResponse } from "next/server";
import type { Complaint } from "@/types";
import { addOfficerClosureProof } from "@/lib/agents";
import { updateComplaintInSupabase } from "@/lib/services/complaintStorage";
import { sendCitizenUpdate } from "@/lib/services/notificationService";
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

    const closureNote =
      typeof body.closureNote === "string" ? body.closureNote : "";

    const closureImageUrl =
      typeof body.closureImageUrl === "string"
        ? body.closureImageUrl
        : undefined;

    let updatedComplaint = addOfficerClosureProof(
      complaint,
      closureNote,
      closureImageUrl
    );

    const citizenDelivery = await sendCitizenUpdate({
      to: updatedComplaint.citizenContact,
      subject: `Resolution proof submitted: ${updatedComplaint.id}`,
      message:
        "A field officer marked your civic issue as resolved. Please verify the resolution in the citizen portal.",
      metadata: {
        complaintId: updatedComplaint.id,
        status: updatedComplaint.status,
      },
    });

    updatedComplaint = appendNotificationAudit(
      updatedComplaint,
      createNotificationAuditItem({
        event: "closure_verification_request",
        recipientRole: "Citizen",
        recipient: updatedComplaint.citizenContact,
        channel: "console",
        status: "sent",
        provider: citizenDelivery.provider,
        message: `Citizen verification request sent for ${updatedComplaint.id}.`,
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
    console.error("[PATCH /api/complaints/[id]/closure]", error);

    return NextResponse.json(
      {
        success: false,
        message:
          error instanceof Error
            ? error.message
            : "Failed to submit closure proof.",
      },
      { status: 500 }
    );
  }
}
