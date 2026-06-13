import type { Complaint } from "@/types";
import { buildTransparencyReport } from "@/lib/agents";
import { buildReportText } from "@/lib/utils/dashboardUtils";
import {
  createSupabaseServiceClient,
  isSupabaseServerConfigured,
} from "@/lib/supabase/server";

export async function saveGovernanceReportToSupabase(
  complaints: Complaint[],
  generatedText?: string
) {
  if (!isSupabaseServerConfigured()) {
    return null;
  }

  const report = buildTransparencyReport(complaints);
  const reportText = generatedText ?? buildReportText(complaints);

  const supabase = createSupabaseServiceClient();

  const { data, error } = await supabase
    .from("governance_reports")
    .insert({
      title: "CivicOps AI Transparency & Governance Report",
      report_period: "live-demo",
      metrics: report,
      generated_text: reportText,
    })
    .select("id")
    .single();

  if (error) {
    throw new Error(`Failed to save governance report: ${error.message}`);
  }

  return data.id as string;
}
