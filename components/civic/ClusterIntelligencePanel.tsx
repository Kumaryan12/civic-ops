import type { Complaint, Priority } from "@/types";
import { toneClass } from "@/lib/utils/formatters";

interface ClusterIntelligencePanelProps {
  complaints: Complaint[];
  onSelectComplaint: (id: string) => void;
}

interface CivicCluster {
  clusterId: string;
  issueLabel: string;
  ward: string;
  departmentName: string;
  complaintCount: number;
  citizenSignalCount: number;
  highestPriority: Priority;
  highestSeverity: number;
  openCount: number;
  representativeComplaintId: string;
}

const PRIORITY_WEIGHT: Record<Priority, number> = {
  Low: 1,
  Medium: 2,
  High: 3,
  Critical: 4,
};

function isOpenStatus(status: string) {
  return !["Resolved", "Citizen Verified", "Closed"].includes(status);
}

function getHighestPriority(complaints: Complaint[]) {
  return complaints.reduce<Priority>((highest, complaint) => {
    return PRIORITY_WEIGHT[complaint.priority] > PRIORITY_WEIGHT[highest]
      ? complaint.priority
      : highest;
  }, "Low");
}

function buildClusters(complaints: Complaint[]): CivicCluster[] {
  const grouped = complaints.reduce<Record<string, Complaint[]>>((acc, complaint) => {
    acc[complaint.clusterId] = acc[complaint.clusterId] ?? [];
    acc[complaint.clusterId].push(complaint);
    return acc;
  }, {});

  return Object.entries(grouped)
    .map(([clusterId, clusterComplaints]) => {
      const representative = [...clusterComplaints].sort(
        (a, b) => b.severityScore - a.severityScore
      )[0];

      const citizenSignalCount = clusterComplaints.reduce(
        (sum, complaint) => sum + complaint.duplicateCount + 1,
        0
      );

      return {
        clusterId,
        issueLabel: representative.issueLabel,
        ward: representative.ward,
        departmentName: representative.departmentName,
        complaintCount: clusterComplaints.length,
        citizenSignalCount,
        highestPriority: getHighestPriority(clusterComplaints),
        highestSeverity: Math.max(
          ...clusterComplaints.map((complaint) => complaint.severityScore)
        ),
        openCount: clusterComplaints.filter((complaint) =>
          isOpenStatus(complaint.status)
        ).length,
        representativeComplaintId: representative.id,
      };
    })
    .sort((a, b) => {
      const priorityDiff =
        PRIORITY_WEIGHT[b.highestPriority] - PRIORITY_WEIGHT[a.highestPriority];

      if (priorityDiff !== 0) return priorityDiff;

      return b.citizenSignalCount - a.citizenSignalCount;
    });
}

export default function ClusterIntelligencePanel({
  complaints,
  onSelectComplaint,
}: ClusterIntelligencePanelProps) {
  const clusters = buildClusters(complaints);

  return (
    <div className="cluster-panel">
      <span className="system-label">Duplicate Detection Agent</span>

      <h3>Civic incident clusters</h3>

      <p>
        Similar citizen complaints are grouped into one civic incident so admins
        avoid duplicate work and can prioritize areas with repeated reports.
      </p>

      {clusters.length === 0 ? (
        <div className="empty-state">
          <strong>No clusters detected</strong>
          <p>New complaint clusters will appear here automatically.</p>
        </div>
      ) : (
        <div className="cluster-list">
          {clusters.map((cluster) => (
            <button
              key={cluster.clusterId}
              className="cluster-item"
              type="button"
              onClick={() => onSelectComplaint(cluster.representativeComplaintId)}
            >
              <div className="cluster-main">
                <strong>{cluster.issueLabel}</strong>

                <span>
                  {cluster.ward} · {cluster.departmentName}
                </span>

                <p>{cluster.clusterId}</p>
              </div>

              <div className="cluster-stats">
                <div>
                  <span>Signals</span>
                  <strong>{cluster.citizenSignalCount}</strong>
                </div>

                <div>
                  <span>Open</span>
                  <strong>{cluster.openCount}</strong>
                </div>

                <div>
                  <span>Severity</span>
                  <strong>{cluster.highestSeverity}</strong>
                </div>
              </div>

              <span className={`badge ${toneClass(cluster.highestPriority)}`}>
                {cluster.highestPriority}
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}