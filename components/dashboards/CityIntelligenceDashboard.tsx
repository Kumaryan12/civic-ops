import type { Complaint, TransparencyReport } from "@/types";
import type { PredictedRisk } from "@/lib/predictiveAgents";
import ClusterIntelligencePanel from "@/components/civic/ClusterIntelligencePanel";
import {
  getCoordinatePosition,
  getMapPosition,
  getSlaBadge,
} from "@/lib/utils/dashboardUtils";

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
    <section className="grid two">
      <div className="card">
        <h2>City Intelligence Dashboard</h2>

        <p>
          This dashboard is for city-level monitoring: hotspot detection,
          duplicate clusters, SLA risk, ward-wise civic load, and predictive
          urban risk forecasting.
        </p>

        <div className="grid three city-intel-metrics">
          <div className="metric">
            <span>Predicted risks</span>
            <strong>{predictedRisks.length}</strong>
          </div>

          <div className="metric">
            <span>SLA risks</span>
            <strong>{slaRisk.length}</strong>
          </div>

          <div className="metric">
            <span>Critical open</span>
            <strong>{criticalOpen.length}</strong>
          </div>
        </div>

        <div className="city-map">
          <div className="map-road one" />
          <div className="map-road two" />
          <div className="map-road three" />

          {complaints.map((complaint) => {
            const size = 36 + Math.min(34, complaint.severityScore / 3);
            const position = getMapPosition(complaint);
            const highRisk =
              complaint.priority === "High" ||
              complaint.priority === "Critical";

            return (
              <button
                key={complaint.id}
                className={`hotspot ${highRisk ? "high-risk" : ""}`}
                style={{ width: size, height: size, ...position }}
                title={`${complaint.issueLabel} · ${complaint.ward}`}
                onClick={() => onSelectComplaint(complaint.id)}
                type="button"
              >
                {complaint.duplicateCount + 1}
              </button>
            );
          })}

          {predictedRisks.map((risk) => {
            const size = 42 + Math.min(46, risk.riskScore / 2);
            const position = getCoordinatePosition(
              risk.latitude,
              risk.longitude
            );

            return (
              <button
                key={risk.id}
                className="predicted-hotspot"
                style={{ width: size, height: size, ...position }}
                title={`${risk.label} · ${risk.ward} · Risk ${risk.riskScore}/100`}
                type="button"
              >
                AI
              </button>
            );
          })}
        </div>
      </div>

      <div className="card">
        <h2>Hotspot and risk summary</h2>

        <div className="prediction-panel">
          <span className="system-label">Predictive Civic Agent</span>

          <h3>Forecasted urban risks</h3>

          {predictedRisks.length === 0 ? (
            <p className="small">No predicted risk generated from current data.</p>
          ) : (
            <div className="prediction-list">
              {predictedRisks.map((risk) => (
                <div className="prediction-item" key={risk.id}>
                  <div className="prediction-score">{risk.riskScore}</div>

                  <div>
                    <strong>{risk.label}</strong>

                    <div className="small">
                      {risk.ward} · Next {risk.forecastWindowHours}h
                    </div>

                    <p>{risk.reason}</p>

                    <span>{risk.recommendedAction}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
        <ClusterIntelligencePanel
  complaints={complaints}
  onSelectComplaint={onSelectComplaint}
/>

        <h2>Ward hotspot summary</h2>

        <div className="trace-list">
          {report.wardReports.length === 0 && (
            <p className="small">No ward-level data available yet.</p>
          )}

          {report.wardReports.map((ward, index) => (
            <div className="trace-step" key={ward.ward}>
              <div className="trace-dot">{index + 1}</div>

              <div>
                <strong>{ward.ward}</strong>

                <div className="small">
                  {ward.total} total complaint(s), {ward.pending} pending,{" "}
                  {ward.critical} critical.
                </div>
              </div>
            </div>
          ))}
        </div>

        <h2 className="section-spacer">SLA risk queue</h2>

        <div className="trace-list">
          {slaRisk.length === 0 && (
            <p className="small">No SLA risk detected right now.</p>
          )}

          {slaRisk.map((complaint) => {
            const sla = getSlaBadge(complaint);

            return (
              <button
                className="risk-item"
                key={complaint.id}
                onClick={() => onSelectComplaint(complaint.id)}
                type="button"
              >
                <div>
                  <strong>{complaint.issueLabel}</strong>

                  <span>
                    {complaint.ward} · {complaint.departmentName}
                  </span>
                </div>

                <span className={`badge ${sla.tone}`}>{sla.label}</span>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}