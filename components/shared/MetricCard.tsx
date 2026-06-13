// components/shared/MetricCard.tsx
import React from "react";

interface MetricCardProps {
  label: string;
  value: string | number;
  helper?: string;
  /** Optional UI prop to color-code the metric based on civic operational status */
  variant?: "neutral" | "brand" | "success" | "warning" | "critical";
}

export default function MetricCard({ 
  label, 
  value, 
  helper,
  variant = "neutral" 
}: MetricCardProps) {
  // Map the variant directly to the CSS variables we defined in globals.css
  const valueColor = variant === "neutral" ? "var(--text)" : `var(--${variant})`;

  return (
    <div className="metric">
      <span>{label}</span>
      <strong style={{ color: valueColor }}>{value}</strong>
      
      {helper && (
        <p 
          className="text-muted" 
          style={{ margin: "8px 0 0", fontSize: "12px", lineHeight: "1.4" }}
        >
          {helper}
        </p>
      )}
    </div>
  );
}