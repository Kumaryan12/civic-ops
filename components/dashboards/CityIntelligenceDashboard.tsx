// components/dashboards/CityIntelligenceDashboard.tsx
"use client";

import dynamic from "next/dynamic";
import type { Complaint, TransparencyReport } from "@/types";
import type { PredictedRisk } from "@/lib/predictiveAgents";
import ClusterIntelligencePanel from "@/components/civic/ClusterIntelligencePanel";
import MetricCard from "@/components/shared/MetricCard";
import { getSlaBadge } from "@/lib/utils/dashboardUtils";

// Dynamically import the real map to prevent Next.js SSR window errors
const RealCityMap = dynamic(() => import("@/components/civic/RealCityMap"), {
  ssr: false,
  loading: () => (
    <div style={{ height: "100%", width: "100%", display: "flex", alignItems: "center", justifyContent: "center", background: "var(--bg-soft)" }}>
      <span className="text-brand" style={{ fontFamily: "monospace", letterSpacing: "0.1em" }}>INITIALIZING GIS UPLINK...</span>
    </div>
  ),
});

interface CityIntelligenceDashboardProps {
  complaints: Complaint[];
  report: TransparencyReport;
  slaRisk: Complaint[];
  criticalOpen: Complaint[];
  predictedRisks: PredictedRisk[];
  onSelectComplaint: (id: string) => void;
}

export default function CityIntelligenceDashboard({
  complaints,
  report,
  slaRisk,
  criticalOpen,
  predictedRisks,
  onSelectComplaint,
}: CityIntelligenceDashboardProps) {
  return (
    <section style={{ display: "flex", flexDirection: "column", gap: "24px", height: "100%" }}>
      
      {/* Header */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end" }}>
        <div>
          <span className="text-brand" style={{ fontSize: "11px", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.05em", display: "block", marginBottom: "6px" }}>
            Live Operations Network
          </span>
          <h2 style={{ margin: 0, fontSize: "24px" }}>City Intelligence & Forecasting</h2>
        </div>
      </div>

      {/* Main Split Layout */}
      <div style={{ display: "grid", gridTemplateColumns: "minmax(0, 1.4fr) minmax(0, 1fr)", gap: "24px", alignItems: "start" }}>
        
        {/* Left Column: GIS Map Console */}
        <div style={{ display: "flex", flexDirection: "column", gap: "24px", position: "sticky", top: "24px" }}>
          
          <div className="card" style={{ padding: "0", overflow: "hidden", border: "1px solid var(--border-focus)", position: "relative" }}>
            
            {/* GIS Map Header (HUD style) */}
            <div style={{ position: "absolute", top: "0", left: "0", right: "0", padding: "16px", background: "linear-gradient(to bottom, rgba(9, 14, 23, 0.9), transparent)", zIndex: 30, display: "flex", justifyContent: "space-between", alignItems: "flex-start", pointerEvents: "none" }}>
              <div>
                <h3 style={{ margin: "0 0 4px", fontSize: "15px", display: "flex", alignItems: "center", gap: "8px", textShadow: "0 2px 4px rgba(0,0,0,0.5)" }}>
                  <span style={{ display: "inline-block", width: "8px", height: "8px", borderRadius: "50%", background: "var(--success)", boxShadow: "0 0 8px var(--success)" }} />
                  Live Spatial Array
                </h3>
                <span className="text-muted" style={{ fontSize: "11px", fontFamily: "monospace", textTransform: "uppercase", letterSpacing: "0.05em" }}>
                  Tracking {complaints.length} Active Nodes
                </span>
              </div>
              <div style={{ textAlign: "right" }}>
                <span className="badge" style={{ background: "rgba(15, 23, 42, 0.8)", border: "1px solid var(--border)" }}>Auto-Refresh ON</span>
              </div>
            </div>

            {/* The Real Leaflet Map Container */}
            <div style={{ position: "relative", height: "560px", background: "var(--bg-soft)", zIndex: 10 }}>
              <RealCityMap 
                complaints={complaints} 
                predictedRisks={predictedRisks} 
                onSelectComplaint={onSelectComplaint} 
              />
            </div>
          </div>

          {/* Core Operational Metrics underneath Map */}
          <div className="grid three">
            <MetricCard label="Forecasted Zones" value={predictedRisks.length} variant={predictedRisks.length > 0 ? "warning" : "neutral"} />
            <MetricCard label="SLA Flashpoints" value={slaRisk.length} variant={slaRisk.length > 0 ? "warning" : "success"} />
            <MetricCard label="Critical Unresolved" value={criticalOpen.length} variant={criticalOpen.length > 0 ? "critical" : "success"} />
          </div>

        </div>

        {/* Right Column: Intelligence Feeds (Scrollable) */}
        <div style={{ display: "flex", flexDirection: "column", gap: "24px" }}>
          
          {/* Predictive Risk Panel */}
          <div className="card" style={{ border: "1px solid rgba(245, 158, 11, 0.3)", background: "linear-gradient(180deg, rgba(245, 158, 11, 0.05) 0%, transparent 100%)" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "16px" }}>
              <div style={{ padding: "6px", background: "rgba(245, 158, 11, 0.1)", borderRadius: "8px", color: "var(--warning)" }}>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M12 2v4"/><path d="M12 18v4"/><path d="M4.93 4.93l2.83 2.83"/><path d="M16.24 16.24l2.83 2.83"/><path d="M2 12h4"/><path d="M18 12h4"/><path d="M4.93 19.07l2.83-2.83"/><path d="M16.24 7.76l2.83-2.83"/></svg>
              </div>
              <div>
                <h3 style={{ margin: 0, fontSize: "16px", color: "var(--text)" }}>Predictive Modeling Feed</h3>
                <span style={{ fontSize: "11px", color: "var(--warning)", textTransform: "uppercase", letterSpacing: "0.05em" }}>Looking ahead 24-48h</span>
              </div>
            </div>

            {predictedRisks.length === 0 ? (
              <p className="text-muted" style={{ margin: 0, fontSize: "13px" }}>No anomalies detected by predictive agents.</p>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
                {predictedRisks.map((risk) => (
                  <div key={risk.id} style={{ padding: "14px", background: "var(--bg-soft)", border: "1px solid var(--border)", borderRadius: "var(--radius-sm)" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "8px" }}>
                      <strong style={{ fontSize: "14px", color: "var(--warning)" }}>{risk.label}</strong>
                      <span className="badge" style={{ background: "rgba(245, 158, 11, 0.1)", color: "var(--warning)", border: "1px solid rgba(245, 158, 11, 0.2)" }}>
                        Risk: {risk.riskScore}/100
                      </span>
                    </div>
                    <div style={{ display: "flex", alignItems: "center", gap: "6px", fontSize: "11px", color: "var(--muted)", textTransform: "uppercase", fontFamily: "monospace", marginBottom: "8px" }}>
                      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>
                      {risk.ward}
                    </div>
                    <p style={{ margin: "0 0 10px", fontSize: "13px", color: "var(--soft)", lineHeight: "1.5" }}>{risk.reason}</p>
                    <div style={{ padding: "8px 10px", background: "var(--bg)", borderRadius: "6px", borderLeft: "2px solid var(--warning)", fontSize: "12px" }}>
                      <strong style={{ color: "var(--text)" }}>AI Action: </strong><span className="text-muted">{risk.recommendedAction}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <ClusterIntelligencePanel complaints={complaints} onSelectComplaint={onSelectComplaint} />

          {/* SLA Risk Queue */}
          <div className="card">
            <h3 style={{ margin: "0 0 16px", fontSize: "16px", display: "flex", alignItems: "center", gap: "8px" }}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--critical)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>
              SLA Flashpoints
            </h3>

            {slaRisk.length === 0 ? (
              <p className="text-muted" style={{ margin: 0, fontSize: "13px" }}>All active nodes within safe operational bounds.</p>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                {slaRisk.map((complaint) => {
                  const sla = getSlaBadge(complaint);
                  return (
                    <button
                      key={complaint.id}
                      onClick={() => onSelectComplaint(complaint.id)}
                      style={{ display: "flex", justifyContent: "space-between", alignItems: "center", width: "100%", padding: "12px", background: "var(--bg-soft)", border: "1px solid var(--border)", borderRadius: "var(--radius-sm)", textAlign: "left", cursor: "pointer", transition: "border-color 0.15s ease" }}
                      onMouseEnter={(e) => e.currentTarget.style.borderColor = 'var(--border-focus)'}
                      onMouseLeave={(e) => e.currentTarget.style.borderColor = 'var(--border)'}
                    >
                      <div>
                        <strong style={{ fontSize: "13px", display: "block", color: "var(--text)" }}>{complaint.issueLabel}</strong>
                        <span className="text-muted" style={{ fontSize: "11px", fontFamily: "monospace" }}>{complaint.ward} &bull; {complaint.departmentName}</span>
                      </div>
                      <span className={`badge ${sla.tone}`} style={{ flexShrink: 0 }}>{sla.label}</span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Ward Hotspot Summary */}
          <div className="card">
            <h3 style={{ margin: "0 0 16px", fontSize: "16px" }}>Ward Load Distribution</h3>
            <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
              {report.wardReports.length === 0 ? (
                <p className="small text-muted">No ward-level data available.</p>
              ) : (
                report.wardReports.map((ward) => (
                  <div key={ward.ward} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "10px 12px", background: "var(--bg-soft)", borderRadius: "var(--radius-sm)", border: "1px solid var(--border)" }}>
                    <strong style={{ fontSize: "13px" }}>{ward.ward}</strong>
                    <div style={{ display: "flex", gap: "12px", fontSize: "11px", fontFamily: "monospace" }}>
                      <span className="text-muted">TOT:{ward.total}</span>
                      <span style={{ color: ward.pending > 0 ? "var(--warning)" : "var(--muted)" }}>PEN:{ward.pending}</span>
                      <span style={{ color: ward.critical > 0 ? "var(--critical)" : "var(--muted)" }}>CRI:{ward.critical}</span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

        </div>
      </div>
    </section>
  );
}