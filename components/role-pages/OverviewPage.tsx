"use client";

import AppFrame from "@/components/layout/AppFrame";
import SystemOverviewDashboard from "@/components/dashboards/SystemOverviewDashboard";
import { useCivicOpsState } from "@/hooks/useCivicOpsState";

export default function OverviewPage() {
  const civic = useCivicOpsState();

  return (
    <AppFrame
      title="System Overview"
      description="Understand how CivicOps AI turns citizen complaints into routed, tracked, escalated, and publicly auditable civic workflows."
    dataMode={civic.dataMode}
  isLoading={civic.isLoading}
  systemHealth={civic.systemHealth}
      systemError={civic.systemError}
  onRefresh={civic.refreshComplaints}
    >
      <SystemOverviewDashboard
        selectedComplaint={civic.selectedComplaint}
        report={civic.report}
        slaRiskCount={civic.slaRisk.length}
        criticalOpenCount={civic.criticalOpen.length}
      />
    </AppFrame>
  );
}