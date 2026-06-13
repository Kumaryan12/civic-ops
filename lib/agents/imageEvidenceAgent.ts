import type { Complaint, ComplaintInput, ImageAnalysisResult, IssueType } from "@/types";

const IMAGE_SIGNAL_KEYWORDS: Array<{
  issueType: IssueType;
  evidence: string[];
  keywords: string[];
}> = [
  {
    issueType: "road_pothole",
    evidence: ["road-surface damage signal"],
    keywords: ["pothole", "road", "crater", "broken road"],
  },
  {
    issueType: "solid_waste_management",
    evidence: ["visible waste accumulation signal"],
    keywords: ["garbage", "trash", "waste", "dump"],
  },
  {
    issueType: "water_leakage",
    evidence: ["visible water leakage signal"],
    keywords: ["water", "leak", "pipe", "pipeline"],
  },
  {
    issueType: "streetlight_fault",
    evidence: ["streetlight infrastructure signal"],
    keywords: ["streetlight", "lamp", "pole", "dark"],
  },
  {
    issueType: "open_manhole",
    evidence: ["open manhole hazard signal"],
    keywords: ["manhole", "drain cover", "uncovered drain"],
  },
  {
    issueType: "drainage_overflow",
    evidence: ["drainage overflow signal"],
    keywords: ["drainage", "sewage", "overflow", "flood"],
  },
];

function hasImage(input: ComplaintInput) {
  return Boolean(input.imageUrl?.trim() || input.imageHint?.trim());
}

function findImageSignals(input: ComplaintInput, complaint: Complaint) {
  const text = `${input.imageHint ?? ""} ${input.description} ${
    complaint.issueLabel
  }`.toLowerCase();

  return IMAGE_SIGNAL_KEYWORDS.find((signal) =>
    signal.keywords.some((keyword) => text.includes(keyword))
  );
}

export async function analyzeImageEvidence(
  input: ComplaintInput,
  complaint: Complaint
): Promise<Complaint> {
  if (!hasImage(input)) {
    return complaint;
  }

  const signal = findImageSignals(input, complaint);

  const imageAnalysis: ImageAnalysisResult = signal
    ? {
        detectedIssueType: signal.issueType,
        confidence: 0.72,
        evidence: signal.evidence,
        provider: "heuristic-fallback",
      }
    : {
        detectedIssueType: complaint.issueType === "other" ? null : complaint.issueType,
        confidence: 0.55,
        evidence: ["photo evidence attached for officer review"],
        provider: "heuristic-fallback",
      };

  return {
    ...complaint,
    imageAnalysis,
    agentTrace: [
      ...complaint.agentTrace,
      {
        agent: "Image Evidence Agent",
        decision:
          imageAnalysis.detectedIssueType === null
            ? "Image attached for manual review"
            : `Image evidence supports ${complaint.issueLabel}`,
        confidence: imageAnalysis.confidence,
        detail:
          "Photo evidence was recorded. No external vision API is configured in this build, so the system used civic evidence hints and complaint context as a fallback.",
      },
    ],
  };
}
