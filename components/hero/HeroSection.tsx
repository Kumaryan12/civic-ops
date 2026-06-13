import type { DashboardView } from "@/types";

interface HeroSectionProps {
  onChangeView: (view: DashboardView) => void;
  onRunAutomationScan: () => void;
}

export default function HeroSection({
  onChangeView,
  onRunAutomationScan,
}: HeroSectionProps) {
  return (
    <section className="hero">
      <div className="kicker">Agentic AI Hackathon 2026 · PS-10</div>

      <h1>CivicOps AI</h1>

      <p>
        An autonomous civic grievance and urban operations system that turns
        citizen complaints into routed, prioritized, tracked, escalated, and
        publicly auditable civic workflows.
      </p>

      <div className="hero-actions">
        <button className="btn" onClick={() => onChangeView("citizen")}>
          Start citizen complaint
        </button>

        <button className="btn secondary" onClick={() => onChangeView("admin")}>
          Open admin control center
        </button>

        <button
          className="btn secondary"
          onClick={() => onChangeView("governance")}
        >
          View governance report
        </button>

        <button className="btn secondary" onClick={onRunAutomationScan}>
          Run autonomous scan
        </button>
      </div>
    </section>
  );
}