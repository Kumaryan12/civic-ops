import type { AiComplaintAnalysis, Complaint, ComplaintInput } from "@/types";
import { processComplaint } from "@/lib/agents";
import { analyzeImageEvidence } from "@/lib/agents/imageEvidenceAgent";
import { generateWorkOrderWithLlm } from "@/lib/agents/workOrderAgent";

export interface ComplaintOrchestrationResult {
  complaint: Complaint;
  deterministicComplaint: Complaint;
}

export async function runComplaintOrchestrator(
  input: ComplaintInput,
  existingComplaints: Complaint[],
  aiAnalysis?: AiComplaintAnalysis | null
): Promise<ComplaintOrchestrationResult> {
  const deterministicComplaint = processComplaint(
    input,
    existingComplaints,
    aiAnalysis
  );
  const evidenceAwareComplaint = await analyzeImageEvidence(
    input,
    deterministicComplaint
  );
  const complaint = await generateWorkOrderWithLlm(evidenceAwareComplaint);

  return {
    complaint: {
      ...complaint,
      agentTrace: [
        ...complaint.agentTrace,
        {
          agent: "Master Orchestrator",
          decision: "Complaint workflow coordinated end-to-end",
          confidence: 0.97,
          detail:
            "Intake, classification, location mapping, routing, duplicate detection, SLA assignment, and escalation monitoring completed.",
        },
      ],
    },
    deterministicComplaint,
  };
}
