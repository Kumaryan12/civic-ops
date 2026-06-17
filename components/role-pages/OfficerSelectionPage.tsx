"use client";

import Link from "next/link";
import AppFrame from "@/components/layout/AppFrame";
import { ISSUE_LABELS } from "@/lib/data";
import { FIELD_OFFICERS, getComplaintsForOfficer } from "@/lib/officers";
import { useCivicOpsState } from "@/hooks/useCivicOpsState";

function isActiveWorkOrder(status: string) {
  return !["Citizen Verified", "Closed"].includes(status);
}

export default function OfficerSelectionPage() {
  const civic = useCivicOpsState();

  return (
    <AppFrame
      title="Field Officer Portal"
      description="Choose a department field team to open its assigned work queue."
      dataMode={civic.dataMode}
      isLoading={civic.isLoading}
      systemHealth={civic.systemHealth}
      systemError={civic.systemError}
      onRefresh={civic.refreshComplaints}
    >
      <section style={{ display: "grid", gap: "20px" }}>
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))",
            gap: "16px",
          }}
        >
          {FIELD_OFFICERS.map((officer) => {
            const activeCount = getComplaintsForOfficer(
              civic.complaints,
              officer.id
            ).filter((complaint) => isActiveWorkOrder(complaint.status)).length;

            return (
              <article
                key={officer.id}
                className="card"
                style={{
                  display: "flex",
                  flexDirection: "column",
                  gap: "16px",
                }}
              >
                <div>
                  <h2 style={{ margin: 0, fontSize: "18px" }}>
                    {officer.name}
                  </h2>
                  <p
                    className="text-muted"
                    style={{ margin: "6px 0 0", fontSize: "13px" }}
                  >
                    {officer.departmentName}
                  </p>
                </div>

                <div style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
                  {officer.handlesIssueTypes.map((issueType) => (
                    <span key={issueType} className="badge neutral">
                      {ISSUE_LABELS[issueType]}
                    </span>
                  ))}
                </div>

                <div
                  style={{
                    marginTop: "auto",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: "12px",
                    paddingTop: "14px",
                    borderTop: "1px solid var(--border)",
                  }}
                >
                  <span className="text-muted" style={{ fontSize: "13px" }}>
                    {activeCount} active work order{activeCount === 1 ? "" : "s"}
                  </span>
                  <Link className="btn primary" href={`/officer/${officer.id}`}>
                    Open work queue
                  </Link>
                </div>
              </article>
            );
          })}
        </div>
      </section>
    </AppFrame>
  );
}
