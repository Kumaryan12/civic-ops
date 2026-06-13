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
      description="Public-safe transparency reports summarize civic performance, department efficiency, ward hotspots, SLA compliance, and AI recommendations."
    dataMode={civic.dataMode}
  isLoading={civic.isLoading}
  systemHealth={civic.systemHealth}
  onRefresh={civic.refreshComplaints}
    >
      <GovernanceReportDashboard
        report={civic.report}
        reportText={civic.reportText}
        onReviewDashboard={() => router.push("/admin")}
      />
    </AppFrame>
  );
}