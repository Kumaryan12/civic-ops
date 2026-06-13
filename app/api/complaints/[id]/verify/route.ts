import { NextResponse } from "next/server";
import type { Complaint } from "@/types";
import {
  rejectResolutionByCitizen,
  verifyResolutionByCitizen,
} from "@/lib/agents";
import { updateComplaintInSupabase } from "@/lib/services/complaintStorage";
import { isSupabaseServerConfigured } from "@/lib/supabase/server";

interface RouteContext {
  params: {
    id: string;
  };
}

type VerificationAction = "verify" | "reject";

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
    const action = body.action as VerificationAction;

    if (complaint.id !== context.params.id) {
      return NextResponse.json(
        {
          success: false,
          message: "Complaint ID mismatch.",
        },
        { status: 400 }
      );
    }

    if (action !== "verify" && action !== "reject") {
      return NextResponse.json(
        {
          success: false,
          message: "action must be verify or reject.",
        },
        { status: 400 }
      );
    }

    const updatedComplaint =
      action === "verify"
        ? verifyResolutionByCitizen(complaint)
        : rejectResolutionByCitizen(complaint);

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
    console.error("[PATCH /api/complaints/[id]/verify]", error);

    return NextResponse.json(
      {
        success: false,
        message:
          error instanceof Error
            ? error.message
            : "Failed to verify complaint resolution.",
      },
      { status: 500 }
    );
  }
}