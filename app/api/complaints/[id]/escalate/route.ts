import { NextResponse } from "next/server";
import type { Complaint } from "@/types";
import { escalateComplaint } from "@/lib/agents";
import { updateComplaintInSupabase } from "@/lib/services/complaintStorage";
import { sendEscalationAlert } from "@/lib/services/notificationService";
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

    const updatedComplaint = escalateComplaint(complaint);

    let databaseId: string | null = null;

    if (isSupabaseServerConfigured()) {
      databaseId = await updateComplaintInSupabase(updatedComplaint);
    }

    await sendEscalationAlert({
      subject: `Escalation triggered: ${updatedComplaint.issueLabel}`,
      message: `${updatedComplaint.id} escalated to ${
        updatedComplaint.escalatedTo ?? "supervisor"
      }. Priority: ${updatedComplaint.priority}.`,
      metadata: {
        complaintId: updatedComplaint.id,
        escalationLevel: updatedComplaint.escalationLevel,
        escalatedTo: updatedComplaint.escalatedTo,
      },
    });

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