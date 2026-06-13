"use client";

import { useRouter } from "next/navigation";
import AppFrame from "@/components/layout/AppFrame";
import CitizenDashboard from "@/components/dashboards/CitizenDashboard";
import { useCivicOpsState } from "@/hooks/useCivicOpsState";

export default function CitizenRolePage() {
  const router = useRouter();
  const civic = useCivicOpsState();

  const submitAndRoute = async () => {
    const complaint = await civic.submitComplaint();

    if (complaint) {
      router.push("/admin");
    }
  };

  return (
    <AppFrame
      title="Citizen Dashboard"
      description="Citizens can report civic problems in natural language and track complaint status using a complaint ID, issue, ward, or contact detail."
    dataMode={civic.dataMode}
  isLoading={civic.isLoading}
  systemHealth={civic.systemHealth}
  onRefresh={civic.refreshComplaints}
    >
      <CitizenDashboard
        form={civic.form}
        setForm={civic.setForm}
        complaints={civic.complaints}
        selectedComplaint={civic.selectedComplaint}
        lastCreatedId={civic.lastCreatedId}
        onSubmitComplaint={submitAndRoute}
        onSelectComplaint={civic.setSelectedId}
        onVerifyComplaint={() =>
          civic.selectedComplaint &&
          civic.verifyCitizenResolution(civic.selectedComplaint.id)
        }
        onRejectComplaint={() =>
          civic.selectedComplaint &&
          civic.rejectCitizenResolution(civic.selectedComplaint.id)
        }
      />
    </AppFrame>
  );
}