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
      description="City officials can monitor hotspots, duplicate clusters, predicted risks, SLA queues, and ward-level civic load."
    
    dataMode={civic.dataMode}
  isLoading={civic.isLoading}
  systemHealth={civic.systemHealth}
  onRefresh={civic.refreshComplaints}
  >
      <div className="hero-actions route-actions">
        <button className="btn" onClick={runScan}>
          Run autonomous scan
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