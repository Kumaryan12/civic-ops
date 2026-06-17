"use client";

import AppFrame from "@/components/layout/AppFrame";
import FieldOfficerDashboard from "@/components/dashboards/FieldOfficerDashboard";
import { useCivicOpsState } from "@/hooks/useCivicOpsState";

export default function OfficerRolePage() {
  const civic = useCivicOpsState();

  return (
    <AppFrame
      title="Field Officer Dashboard"
      description="View assigned work orders and submit closure proof."
      dataMode={civic.dataMode}
      isLoading={civic.isLoading}
      systemHealth={civic.systemHealth}
      systemError={civic.systemError}
      onRefresh={civic.refreshComplaints}
    >
      <FieldOfficerDashboard
        complaints={civic.complaints}
        selectedComplaint={civic.selectedComplaint}
        onSelectComplaint={civic.setSelectedId}
        onProgressComplaint={civic.progressComplaint}
        onEscalateComplaint={civic.escalateComplaint}
        onSubmitClosureProof={civic.submitOfficerClosureProof}
      />
    </AppFrame>
  );
}
