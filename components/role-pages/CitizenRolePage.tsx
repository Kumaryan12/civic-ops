"use client";

import AppFrame from "@/components/layout/AppFrame";
import CitizenDashboard from "@/components/dashboards/CitizenDashboard";
import { useCivicOpsState } from "@/hooks/useCivicOpsState";

export default function CitizenRolePage() {
  const civic = useCivicOpsState();

  const submitAndRoute = async () => {
    await civic.submitComplaint();
  };

  return (
    <AppFrame
      title="Citizen Civic Portal"
      description="Report and track civic issues."
      dataMode={civic.dataMode}
      isLoading={civic.isLoading}
      systemHealth={civic.systemHealth}
      systemError={civic.systemError}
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
