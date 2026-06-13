import { z } from "zod";
import type { Complaint, WorkOrderGuidance } from "@/types";
import { callJsonLlm, isLlmConfigured } from "@/lib/llm/provider";

const WorkOrderSchema = z.object({
  taskTitle: z.string().min(8),
  requiredAction: z.string().min(20),
  safetyProtocol: z.string().min(10),
  checklist: z.array(z.string().min(6)).min(3).max(7),
  closureProof: z.array(z.string().min(4)).min(2).max(5),
  verificationRule: z.string().min(12),
});

function buildPrompt(complaint: Complaint) {
  return `
Create a municipal field work order for this civic complaint.

Complaint:
- ID: ${complaint.id}
- Issue: ${complaint.issueLabel}
- Description: ${complaint.description}
- Department: ${complaint.departmentName}
- Ward: ${complaint.ward}
- Location: ${complaint.locationText}
- Priority: ${complaint.priority}
- Severity: ${complaint.severityScore}/100
- SLA hours: ${complaint.slaHours}
- Urgency signals: ${complaint.urgencySignals.join(", ") || "none"}
- Duplicate reports: ${complaint.duplicateCount}

Return only valid JSON:
{
  "taskTitle": "short field task title",
  "requiredAction": "specific municipal action for the assigned department",
  "safetyProtocol": "safety instruction appropriate to the hazard",
  "checklist": ["field step 1", "field step 2", "field step 3"],
  "closureProof": ["proof item 1", "proof item 2"],
  "verificationRule": "how the system should verify or monitor after officer closure"
}

Rules:
- Do not invent citizen private data.
- Keep instructions practical for municipal field staff.
- Match the assigned department and issue type.
- Mention escalation or barricading only when operationally justified.
- Keep each checklist item under 18 words.
`;
}

export async function generateWorkOrderWithLlm(
  complaint: Complaint
): Promise<Complaint> {
  if (!isLlmConfigured()) {
    return complaint;
  }

  const workOrder = await callJsonLlm(buildPrompt(complaint), WorkOrderSchema, {
    maxTokens: 900,
    temperature: 0.2,
  });

  if (!workOrder) {
    return {
      ...complaint,
      agentTrace: [
        ...complaint.agentTrace,
        {
          agent: "Work Order Generation Agent",
          decision: "LLM work order unavailable, template used",
          confidence: 1,
          detail:
            "The external LLM failed or returned invalid JSON. The deterministic work-order template remains available.",
        },
      ],
    };
  }

  const guidance: WorkOrderGuidance = {
    ...workOrder,
    source: "llm",
  };

  return {
    ...complaint,
    workOrder: guidance,
    agentTrace: [
      ...complaint.agentTrace,
      {
        agent: "Work Order Generation Agent",
        decision: "Generated department-specific field work order",
        confidence: 0.9,
        detail:
          "The LLM produced structured field instructions, safety protocol, closure proof requirements, and verification guidance.",
      },
    ],
  };
}
