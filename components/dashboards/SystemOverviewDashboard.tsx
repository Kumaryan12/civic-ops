import type { Complaint, TransparencyReport } from "@/types";
import OrchestratorPanel from "@/components/OrchestratorPanel";
import MetricCard from "@/components/shared/MetricCard";

interface SystemOverviewDashboardProps {
  selectedComplaint: Complaint | null;
  report: TransparencyReport;
  slaRiskCount: number;
  criticalOpenCount: number;
}

export default function SystemOverviewDashboard({
  selectedComplaint,
  report,
  slaRiskCount,
  criticalOpenCount,
}: SystemOverviewDashboardProps) {
  return (
    <section className="grid two">
      <div className="card">
        <h2>What problem are we solving?</h2>

        <p>
          Most civic platforms stop at complaint registration. The real problem
          is what happens after a complaint is submitted: wrong department
          assignment, duplicate reports, no SLA visibility, delayed escalation,
          and weak public transparency.
        </p>

        <div className="flow-box">
          <div>Citizen Complaint</div>
          <span>→</span>
          <div>AI Understanding</div>
          <span>→</span>
          <div>Routing</div>
          <span>→</span>
          <div>SLA Tracking</div>
          <span>→</span>
          <div>Escalation</div>
          <span>→</span>
          <div>Governance Report</div>
        </div>
      </div>

      <div className="card">
        <OrchestratorPanel complaint={selectedComplaint} />
      </div>

      <div className="grid three overview-metrics">
        <MetricCard label="Total complaints" value={report.totalComplaints} />
        <MetricCard label="SLA risks" value={slaRiskCount} />
        <MetricCard label="Critical open" value={criticalOpenCount} />
      </div>
    </section>
  );
}