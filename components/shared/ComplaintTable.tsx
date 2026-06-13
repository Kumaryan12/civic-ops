import type { Complaint } from "@/types";
import { toneClass } from "@/lib/utils/formatters";
import { getSlaBadge } from "@/lib/utils/dashboardUtils";

interface ComplaintTableProps {
  complaints: Complaint[];
  onSelectComplaint: (id: string) => void;
  emptyMessage?: string;
}

export default function ComplaintTable({
  complaints,
  onSelectComplaint,
  emptyMessage = "No complaints available.",
}: ComplaintTableProps) {
  if (complaints.length === 0) {
    return (
      <div className="empty-state">
        <strong>No complaints found</strong>
        <p>{emptyMessage}</p>
      </div>
    );
  }

  return (
    <table className="complaint-table">
      <thead>
        <tr>
          <th>Issue</th>
          <th>Ward</th>
          <th>Department</th>
          <th>Priority</th>
          <th>SLA</th>
          <th>Status</th>
        </tr>
      </thead>

      <tbody>
        {complaints.map((complaint) => {
          const sla = getSlaBadge(complaint);

          return (
            <tr
              key={complaint.id}
              className="complaint-row"
              onClick={() => onSelectComplaint(complaint.id)}
            >
              <td>
                <strong>{complaint.issueLabel}</strong>
                <div className="small">{complaint.id}</div>
              </td>

              <td>{complaint.ward}</td>

              <td>
                <span className="small">{complaint.departmentName}</span>
              </td>

              <td>
                <span className={`badge ${toneClass(complaint.priority)}`}>
                  {complaint.priority}
                </span>
              </td>

              <td>
                <span className={`badge ${sla.tone}`}>{sla.label}</span>
              </td>

              <td>{complaint.status}</td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}