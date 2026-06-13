import type { Complaint, ComplaintInput } from "@/types";
import { callStructuredLlm, isLlmConfigured } from "@/lib/llm/provider";

function buildPrompt(input: ComplaintInput, complaint: Complaint) {
  return `
You are helping a smart city civic operations system analyze a citizen complaint.

Citizen complaint:
"${input.description}"

Citizen location text:
"${input.locationText}"

Current deterministic system output:
- Issue type: ${complaint.issueType}
- Issue label: ${complaint.issueLabel}
- Ward: ${complaint.ward}
- Department: ${complaint.departmentName}
- Priority: ${complaint.priority}
- Severity score: ${complaint.severityScore}/100
- SLA hours: ${complaint.slaHours}

Return only valid JSON in this exact shape:
{
  "issueType": "string",
  "issueLabel": "string",
  "summary": "short civic operations summary",
  "urgencySignals": ["signal 1", "signal 2"],
  "riskFactors": ["risk 1", "risk 2"],
  "reasoning": "brief explanation of why this complaint was classified and prioritized this way",
  "confidence": 0.0
}

Rules:
- Do not diagnose legal or medical issues.
- Do not invent private citizen data.
- Keep the output useful for municipal admins.
- Confidence must be between 0 and 1.
- Use the deterministic output as the base truth unless the complaint clearly suggests a better civic interpretation.
`;
}

export async function enhanceComplaintWithLlm(
  input: ComplaintInput,
  complaint: Complaint
): Promise<Complaint> {
  if (!isLlmConfigured()) {
    return {
      ...complaint,
      agentTrace: [
        ...complaint.agentTrace,
        {
          agent: "LLM Reasoning Layer",
          decision: "Skipped external LLM reasoning",
          confidence: 1,
          detail:
            "No OpenAI or Anthropic API key is configured. Deterministic civic agents handled the workflow.",
        },
      ],
    };
  }

  const llmResult = await callStructuredLlm(buildPrompt(input, complaint));

  if (!llmResult) {
    return {
      ...complaint,
      agentTrace: [
        ...complaint.agentTrace,
        {
          agent: "LLM Reasoning Layer",
          decision: "LLM unavailable, fallback used",
          confidence: 1,
          detail:
            "The LLM call failed or returned invalid JSON. Deterministic agents preserved reliable demo behavior.",
        },
      ],
    };
  }

  const mergedUrgencySignals = Array.from(
    new Set([...complaint.urgencySignals, ...llmResult.urgencySignals])
  );

  return {
    ...complaint,
    urgencySignals: mergedUrgencySignals,
    agentTrace: [
      ...complaint.agentTrace,
      {
        agent: "LLM Reasoning Layer",
        decision: "External LLM reasoning completed",
        confidence: llmResult.confidence,
        detail: llmResult.reasoning,
      },
      {
        agent: "Civic Risk Explanation Agent",
        decision: llmResult.summary,
        confidence: llmResult.confidence,
        detail:
          llmResult.riskFactors.length > 0
            ? `Risk factors: ${llmResult.riskFactors.join(", ")}.`
            : "No extra risk factors identified by the LLM.",
      },
    ],
  };
}