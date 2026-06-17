"use client";

import Link from "next/link";
import AppFrame from "@/components/layout/AppFrame";
import FieldOfficerDashboard from "@/components/dashboards/FieldOfficerDashboard";
import {
  getComplaintsForOfficer,
  getOfficerById,
} from "@/lib/officers";
import { useCivicOpsState } from "@/hooks/useCivicOpsState";

interface DepartmentOfficerRolePageProps {
  officerId: string;
}

export default function DepartmentOfficerRolePage({
  officerId,
}: DepartmentOfficerRolePageProps) {
  const civic = useCivicOpsState();
  const officer = getOfficerById(officerId);

  if (!officer) {
    return (
      <AppFrame
        title="Officer profile not found"
        description="Select a valid department field team."
        dataMode={civic.dataMode}
        isLoading={civic.isLoading}
        systemHealth={civic.systemHealth}
      systemError={civic.systemError}
        onRefresh={civic.refreshComplaints}
      >
        <div
          className="card"
          style={{
            borderStyle: "dashed",
            borderColor: "var(--border-focus)",
            padding: "48px 24px",
            textAlign: "center",
          }}
        >
          <strong>No matching officer profile</strong>
          <p className="text-muted" style={{ margin: "6px 0 18px" }}>
            This field team does not exist in the demo role setup.
          </p>
          <Link className="btn primary" href="/officer">
            Back to officer portal
          </Link>
        </div>
      </AppFrame>
    );
  }

  const filteredComplaints = getComplaintsForOfficer(
    civic.complaints,
    officer.id
  );

  const selectedComplaintBelongsToOfficer =
    civic.selectedComplaint &&
    filteredComplaints.some(
      (complaint) => complaint.id === civic.selectedComplaint?.id
    );

  const selectedComplaint = selectedComplaintBelongsToOfficer
    ? civic.selectedComplaint
    : filteredComplaints[0] ?? null;

  const selectOfficerComplaint = (id: string) => {
    if (filteredComplaints.some((complaint) => complaint.id === id)) {
      civic.setSelectedId(id);
    }
  };

  return (
    <AppFrame
      title={officer.roleTitle}
      description="Department-specific work orders assigned to this field team."
      dataMode={civic.dataMode}
      isLoading={civic.isLoading}
      systemHealth={civic.systemHealth}
      systemError={civic.systemError}
      onRefresh={civic.refreshComplaints}
    >
      <FieldOfficerDashboard
        officerProfile={officer}
        complaints={filteredComplaints}
        selectedComplaint={selectedComplaint}
        onSelectComplaint={selectOfficerComplaint}
        onProgressComplaint={civic.progressComplaint}
        onEscalateComplaint={civic.escalateComplaint}
        onSubmitClosureProof={civic.submitOfficerClosureProof}
      />
    </AppFrame>
  );
}
