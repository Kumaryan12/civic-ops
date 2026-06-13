import { z } from "zod";
import { ISSUE_LABELS } from "@/lib/data";
import { callJsonLlm } from "@/lib/llm/provider";
import type { AiComplaintAnalysis, ComplaintInput, IssueType } from "@/types";

const ALLOWED_ISSUE_TYPES: IssueType[] = [
  "open_manhole",
  "water_leakage",
  "drainage_overflow",
  "traffic_signal_fault",
  "streetlight_fault",
  "road_pothole",
  "illegal_dumping",
  "solid_waste_management",
  "other",
];

const AiComplaintAnalysisSchema = z.object({
  issueType: z.string(),
  issueLabel: z.string(),
  summary: z.string(),
  urgencySignals: z.array(z.string()),
  riskFactors: z.array(z.string()),
  reasoning: z.string(),
  confidence: z.number().min(0).max(1),
});

function normalizeIssueType(value: string): IssueType {
  return ALLOWED_ISSUE_TYPES.includes(value as IssueType)
    ? (value as IssueType)
    : "other";
}

function buildClassifierPrompt(input: ComplaintInput) {
  const hasDeviceLocation =
    typeof input.latitude === "number" && typeof input.longitude === "number";

  return `
You are the LLM Complaint Understanding Agent for a real civic grievance platform.

Classify the citizen complaint from natural language into exactly one valid issue type.

Citizen complaint:
"${input.description}"

Citizen landmark/location note:
"${input.locationText || "Not provided"}"

Location source:
${
  hasDeviceLocation
    ? `Browser GPS captured latitude ${input.latitude}, longitude ${input.longitude}${
        typeof input.locationAccuracy === "number"
          ? `, accuracy ${Math.round(input.locationAccuracy)} meters`
          : ""
      }.`
    : "No GPS coordinates were provided."
}

Allowed issue types:
${ALLOWED_ISSUE_TYPES.join(", ")}

Return only valid JSON in this exact shape:
{
  "issueType": "one of the allowed issue types",
  "issueLabel": "human readable issue label",
  "summary": "one sentence operational summary",
  "urgencySignals": ["safety risk", "public health risk"],
  "riskFactors": ["why this may be urgent"],
  "reasoning": "brief explanation of classification and priority reasoning",
  "confidence": 0.0
}

Rules:
- Use the complaint text as the source of truth for issue classification.
- Use GPS only as location evidence. Do not infer issue type from coordinates.
- Never invent a ward, sector, jurisdiction, municipality, address, or landmark.
- Never invent coordinates.
- If the issue is unclear or not in the allowed list, use "other".
- Confidence must be between 0 and 1.
`;
}

export async function classifyComplaintWithLlm(
  input: ComplaintInput
): Promise<AiComplaintAnalysis | null> {
  const result = await callJsonLlm(
    buildClassifierPrompt(input),
    AiComplaintAnalysisSchema,
    {
      system:
        "You are a civic complaint classifier. Return only valid JSON. Do not include markdown.",
      maxTokens: 700,
      temperature: 0.1,
    }
  );

  if (!result) {
    return null;
  }

  const issueType = normalizeIssueType(result.issueType);

  return {
    issueType,
    issueLabel: result.issueLabel.trim() || ISSUE_LABELS[issueType],
    summary: result.summary.trim(),
    urgencySignals: result.urgencySignals
      .map((signal) => signal.trim())
      .filter(Boolean),
    riskFactors: result.riskFactors
      .map((riskFactor) => riskFactor.trim())
      .filter(Boolean),
    reasoning: result.reasoning.trim(),
    confidence: result.confidence,
  };
}
