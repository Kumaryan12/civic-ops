import type { ComplaintStatus } from "@/types";
import { STATUS_FLOW } from "@/lib/agents";

interface StatusFlowProps {
  currentStatus: ComplaintStatus;
}

export default function StatusFlow({ currentStatus }: StatusFlowProps) {
  return (
    <div className="status-flow">
      {STATUS_FLOW.map((status) => (
        <span
          key={status}
          className={`status-pill ${currentStatus === status ? "active" : ""}`}
        >
          {status}
        </span>
      ))}
    </div>
  );
}