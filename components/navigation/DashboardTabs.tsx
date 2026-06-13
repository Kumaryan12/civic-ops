import type { DashboardView } from "@/types";

interface DashboardTabsProps {
  activeView: DashboardView;
  onChangeView: (view: DashboardView) => void;
  onResetDemo: () => void;
}

const TABS: Array<{
  label: string;
  view: DashboardView;
}> = [
  {
    label: "1. System Overview",
    view: "overview",
  },
  {
    label: "2. Citizen Dashboard",
    view: "citizen",
  },
  {
    label: "3. Admin Control Center",
    view: "admin",
  },
  {
    label: "4. Field Officer Dashboard",
    view: "officer",
  },
  {
    label: "5. Supervisor Escalation",
    view: "supervisor",
  },
  {
    label: "6. City Intelligence",
    view: "intelligence",
  },
  {
    label: "7. Governance Report",
    view: "governance",
  },
];

export default function DashboardTabs({
  activeView,
  onChangeView,
  onResetDemo,
}: DashboardTabsProps) {
  return (
    <nav className="nav-tabs" aria-label="CivicOps dashboards">
      {TABS.map((tab) => (
        <button
          key={tab.view}
          className={`tab ${activeView === tab.view ? "active" : ""}`}
          onClick={() => onChangeView(tab.view)}
        >
          {tab.label}
        </button>
      ))}

      <button className="tab" onClick={onResetDemo}>
        Reset Demo
      </button>
    </nav>
  );
}