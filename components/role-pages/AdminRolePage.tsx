"use client";

import AppFrame from "@/components/layout/AppFrame";
import AdminControlCenter from "@/components/dashboards/AdminControlCenter";
import { useCivicOpsState } from "@/hooks/useCivicOpsState";

export default function AdminRolePage() {
  const civic = useCivicOpsState();

  return (
    <AppFrame
      title="Admin Control Center"
      description="Monitor complaints, evidence, routing, and SLA risk."
      dataMode={civic.dataMode}
      isLoading={civic.isLoading}
      systemHealth={civic.systemHealth}
      systemError={civic.systemError}
      onRefresh={civic.refreshComplaints}
    >
      <AdminControlCenter
        complaints={civic.complaints}
        selectedComplaint={civic.selectedComplaint}
        report={civic.report}
        lastCreatedId={civic.lastCreatedId}
        onSelectComplaint={civic.setSelectedId}
        onProgressComplaint={civic.progressComplaint}
        onEscalateComplaint={civic.escalateComplaint}
        onVerifyComplaint={civic.verifyCitizenResolution}
        onRejectComplaint={civic.rejectCitizenResolution}
      />
    </AppFrame>
  );
}
