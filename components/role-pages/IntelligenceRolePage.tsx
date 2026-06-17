"use client";

import AppFrame from "@/components/layout/AppFrame";
import CityIntelligenceDashboard from "@/components/dashboards/CityIntelligenceDashboard";
import { useCivicOpsState } from "@/hooks/useCivicOpsState";

export default function IntelligenceRolePage() {
  const civic = useCivicOpsState();

  const runScan = () => {
    civic.runAutomationScan();
  };

  return (
    <AppFrame
      title="City Intelligence"
      description="Monitor hotspots, risk zones, and ward load."
      dataMode={civic.dataMode}
      isLoading={civic.isLoading}
      systemHealth={civic.systemHealth}
      systemError={civic.systemError}
      onRefresh={civic.refreshComplaints}
    >
      <div className="hero-actions route-actions">
        <button className="btn" onClick={runScan}>
          Refresh risk scan
        </button>
      </div>

      <CityIntelligenceDashboard
        complaints={civic.complaints}
        report={civic.report}
        slaRisk={civic.slaRisk}
        criticalOpen={civic.criticalOpen}
        predictedRisks={civic.predictedRisks}
        onSelectComplaint={civic.setSelectedId}
      />
    </AppFrame>
  );
}
