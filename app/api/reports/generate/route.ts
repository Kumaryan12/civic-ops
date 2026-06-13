import { NextResponse } from "next/server";
import type { Complaint } from "@/types";
import { buildTransparencyReport } from "@/lib/agents";
import { enhanceGovernanceReportWithLlm } from "@/lib/agents/governanceReportAgent";
import { buildReportText } from "@/lib/utils/dashboardUtils";
import { getComplaintsFromSupabase } from "@/lib/services/complaintStorage";
import { saveGovernanceReportToSupabase } from "@/lib/services/reportService";
import { isSupabaseServerConfigured } from "@/lib/supabase/server";

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => ({}));

    let complaints: Complaint[] = [];

    if (isSupabaseServerConfigured()) {
      complaints = (await getComplaintsFromSupabase()) ?? [];
    } else if (Array.isArray(body.complaints)) {
      complaints = body.complaints as Complaint[];
    }

    const report = buildTransparencyReport(complaints);
    const fallbackReportText = buildReportText(complaints);
    const reportText = await enhanceGovernanceReportWithLlm(
      report,
      complaints,
      fallbackReportText
    );

    let reportId: string | null = null;

    if (isSupabaseServerConfigured()) {
      reportId = await saveGovernanceReportToSupabase(complaints, reportText);
    }

    return NextResponse.json({
      success: true,
      mode: isSupabaseServerConfigured() ? "supabase" : "local",
      reportId,
      report,
      reportText,
    });
  } catch (error) {
    console.error("[POST /api/reports/generate]", error);

    return NextResponse.json(
      {
        success: false,
        message:
          error instanceof Error
            ? error.message
            : "Failed to generate governance report.",
      },
      {
        status: 500,
      }
    );
  }
}
