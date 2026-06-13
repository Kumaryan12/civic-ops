import { z } from "zod";
import type { Complaint, TransparencyReport } from "@/types";
import { callJsonLlm, isLlmConfigured } from "@/lib/llm/provider";

const GovernanceReportSchema = z.object({
  executiveSummary: z.string().min(40),
  operationalRisks: z.array(z.string().min(12)).min(1).max(5),
  departmentActions: z.array(z.string().min(12)).min(1).max(5),
  publicUpdate: z.string().min(30),
  accountabilityNotes: z.array(z.string().min(12)).min(1).max(5),
});

function summarizeComplaints(complaints: Complaint[]) {
  return complaints.slice(0, 12).map((complaint) => ({
    id: complaint.id,
    issue: complaint.issueLabel,
    ward: complaint.ward,
    department: complaint.departmentName,
    priority: complaint.priority,
    status: complaint.status,
    severityScore: complaint.severityScore,
    duplicateCount: complaint.duplicateCount,
    escalationLevel: complaint.escalationLevel,
  }));
}

function buildPrompt(report: TransparencyReport, complaints: Complaint[]) {
  return `
Create a public-safe governance report narrative for a smart city civic operations dashboard.

Aggregate metrics:
${JSON.stringify(report, null, 2)}

Complaint sample:
${JSON.stringify(summarizeComplaints(complaints), null, 2)}

Return only valid JSON:
{
  "executiveSummary": "short paragraph for city leadership",
  "operationalRisks": ["risk 1", "risk 2"],
  "departmentActions": ["action 1", "action 2"],
  "publicUpdate": "citizen-safe public update without private data",
  "accountabilityNotes": ["note 1", "note 2"]
}

Rules:
- Do not include citizen names, phone numbers, or private identifiers.
- Use only the supplied metrics and complaint sample.
- Be concrete and action-oriented.
- Keep the public update suitable for a municipal transparency portal.
`;
}

function renderLlmReport(
  generatedAt: string,
  result: z.infer<typeof GovernanceReportSchema>
) {
  return `CivicOps AI LLM Governance Brief

Generated At: ${generatedAt}

Executive Summary
${result.executiveSummary}

Operational Risks
${result.operationalRisks.map((item, index) => `${index + 1}. ${item}`).join("\n")}

Department Actions
${result.departmentActions.map((item, index) => `${index + 1}. ${item}`).join("\n")}

Public Update
${result.publicUpdate}

Accountability Notes
${result.accountabilityNotes.map((item, index) => `${index + 1}. ${item}`).join("\n")}`;
}

export async function enhanceGovernanceReportWithLlm(
  report: TransparencyReport,
  complaints: Complaint[],
  fallbackText: string
) {
  if (!isLlmConfigured()) {
    return fallbackText;
  }

  const result = await callJsonLlm(
    buildPrompt(report, complaints),
    GovernanceReportSchema,
    {
      maxTokens: 1200,
      temperature: 0.2,
    }
  );

  if (!result) {
    return `${fallbackText}

LLM Governance Layer
The external LLM was unavailable or returned invalid JSON, so this report uses deterministic civic metrics.`;
  }

  return renderLlmReport(report.generatedAt, result);
}
