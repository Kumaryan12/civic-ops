"use client";

import HeroSection from "@/components/hero/HeroSection";
import DashboardTabs from "@/components/navigation/DashboardTabs";

import SystemOverviewDashboard from "@/components/dashboards/SystemOverviewDashboard";
import CitizenDashboard from "@/components/dashboards/CitizenDashboard";
import AdminControlCenter from "@/components/dashboards/AdminControlCenter";
import FieldOfficerDashboard from "@/components/dashboards/FieldOfficerDashboard";
import SupervisorDashboard from "@/components/dashboards/SupervisorDashboard";
import CityIntelligenceDashboard from "@/components/dashboards/CityIntelligenceDashboard";
import GovernanceReportDashboard from "@/components/dashboards/GovernanceReportDashboard";

import { useCivicOpsState } from "@/hooks/useCivicOpsState";

export default function CivicOpsApp() {
  const civic = useCivicOpsState();

  return (
    <main className="app-shell">
      <HeroSection
        onChangeView={civic.setActiveView}
        onRunAutomationScan={civic.runAutomationScan}
      />

      <DashboardTabs
        activeView={civic.activeView}
        onChangeView={civic.setActiveView}
        onResetDemo={civic.resetDemo}
      />

      {civic.activeView === "overview" && (
        <SystemOverviewDashboard
          selectedComplaint={civic.selectedComplaint}
          report={civic.report}
          slaRiskCount={civic.slaRisk.length}
          criticalOpenCount={civic.criticalOpen.length}
        />
      )}

      {civic.activeView === "citizen" && (
        <CitizenDashboard
          form={civic.form}
          setForm={civic.setForm}
          complaints={civic.complaints}
          selectedComplaint={civic.selectedComplaint}
          lastCreatedId={civic.lastCreatedId}
          onSubmitComplaint={async () => {
  await civic.submitComplaint();
}}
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
      )}

      {civic.activeView === "admin" && (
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
      )}

      {civic.activeView === "officer" && (
  <FieldOfficerDashboard
    complaints={civic.complaints}
    selectedComplaint={civic.selectedComplaint}
    onSelectComplaint={civic.setSelectedId}
    onProgressComplaint={civic.progressComplaint}
    onEscalateComplaint={civic.escalateComplaint}
    onSubmitClosureProof={civic.submitOfficerClosureProof}
  />
)}

      {civic.activeView === "supervisor" && (
        <SupervisorDashboard
          complaints={civic.complaints}
          report={civic.report}
          selectedComplaint={civic.selectedComplaint}
          onSelectComplaint={civic.setSelectedId}
          onEscalate={civic.escalateComplaint}
          onProgress={civic.progressComplaint}
        />
      )}

      {civic.activeView === "intelligence" && (
        <CityIntelligenceDashboard
          complaints={civic.complaints}
          report={civic.report}
          slaRisk={civic.slaRisk}
          criticalOpen={civic.criticalOpen}
          predictedRisks={civic.predictedRisks}
          onSelectComplaint={civic.setSelectedId}
        />
      )}

      {civic.activeView === "governance" && (
        <GovernanceReportDashboard
          complaints={civic.complaints}
          report={civic.report}
          reportText={civic.reportText}
          isGeneratingReport={civic.isGeneratingReport}
          onGenerateReport={civic.generateGovernanceReport}
          onReviewDashboard={() => civic.setActiveView("admin")}
        />
      )}

      <p className="footer-note">
        Built for PS-10 as a multi-agent civic operations MVP. Current version
        uses deterministic agents for reliable hackathon demonstration.
      </p>
    </main>
  );
}
