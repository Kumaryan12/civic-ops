"use client";

import { useRouter } from "next/navigation";
import AppFrame from "@/components/layout/AppFrame";
import GovernanceReportDashboard from "@/components/dashboards/GovernanceReportDashboard";
import { useCivicOpsState } from "@/hooks/useCivicOpsState";

export default function GovernanceRolePage() {
  const router = useRouter();
  const civic = useCivicOpsState();

  return (
    <AppFrame
      title="Governance Report"
      description="Public service performance and accountability."
      dataMode={civic.dataMode}
      isLoading={civic.isLoading}
      systemHealth={civic.systemHealth}
      onRefresh={civic.refreshComplaints}
    >
      <GovernanceReportDashboard
        report={civic.report}
        reportText={civic.reportText}
        isGeneratingReport={civic.isGeneratingReport}
        onGenerateReport={civic.generateGovernanceReport}
        onReviewDashboard={() => router.push("/admin")}
      />
    </AppFrame>
  );
}
