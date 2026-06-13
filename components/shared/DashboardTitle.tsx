import type { ReactNode } from "react";

interface DashboardTitleProps {
  label: string;
  title: string;
  description: string;
  actions?: ReactNode;
}

export default function DashboardTitle({
  label,
  title,
  description,
  actions,
}: DashboardTitleProps) {
  return (
    <div className="dashboard-title">
      <div>
        <span className="system-label">{label}</span>
        <h2>{title}</h2>
      </div>

      <div className="dashboard-title-right">
        <p>{description}</p>
        {actions}
      </div>
    </div>
  );
}