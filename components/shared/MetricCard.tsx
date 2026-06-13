interface MetricCardProps {
  label: string;
  value: string | number;
  helper?: string;
}

export default function MetricCard({ label, value, helper }: MetricCardProps) {
  return (
    <div className="metric">
      <span>{label}</span>
      <strong>{value}</strong>
      {helper && <p className="metric-helper">{helper}</p>}
    </div>
  );
}