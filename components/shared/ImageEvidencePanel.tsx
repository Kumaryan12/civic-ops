import type { Complaint } from "@/types";

interface ImageEvidencePanelProps {
  complaint: Complaint | null;
  title?: string;
}

export default function ImageEvidencePanel({
  complaint,
  title = "Image evidence",
}: ImageEvidencePanelProps) {
  if (!complaint?.imageUrl) {
    return (
      <div className="image-evidence empty-image-evidence">
        <span className="system-label">{title}</span>
        <p className="small">
          No image evidence uploaded for this complaint.
        </p>
      </div>
    );
  }

  return (
    <div className="image-evidence">
      <div className="image-evidence-header">
        <div>
          <span className="system-label">{title}</span>
          <h3>Citizen uploaded evidence</h3>
        </div>

        <span className="badge success">Evidence attached</span>
      </div>

      <img
        src={complaint.imageUrl}
        alt={`Evidence for ${complaint.issueLabel}`}
        className="evidence-image"
      />

      {complaint.imageHint && (
        <p className="small">Image note: {complaint.imageHint}</p>
      )}
    </div>
  );
}