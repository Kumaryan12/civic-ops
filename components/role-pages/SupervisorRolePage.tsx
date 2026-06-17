"use client";

import AppFrame from "@/components/layout/AppFrame";
import SupervisorDashboard from "@/components/dashboards/SupervisorDashboard";
import { useCivicOpsState } from "@/hooks/useCivicOpsState";

export default function SupervisorRolePage() {
  const civic = useCivicOpsState();

  return (
    <AppFrame
      title="Supervisor Escalation"
      description="Review escalated, breached, and critical cases."
      dataMode={civic.dataMode}
      isLoading={civic.isLoading}
      systemHealth={civic.systemHealth}
      systemError={civic.systemError}
      onRefresh={civic.refreshComplaints}
    >
      <SupervisorDashboard
        complaints={civic.complaints}
        report={civic.report}
        selectedComplaint={civic.selectedComplaint}
        onSelectComplaint={civic.setSelectedId}
        onEscalate={civic.escalateComplaint}
        onProgress={civic.progressComplaint}
      />
    </AppFrame>
  );
}
