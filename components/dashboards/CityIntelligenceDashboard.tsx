// components/dashboards/CityIntelligenceDashboard.tsx
"use client";

import dynamic from "next/dynamic";
import type { ReactNode } from "react";
import { useMemo, useState } from "react";
import {
  Activity,
  AlertTriangle,
  Crosshair,
  Layers3,
  MapPinned,
  Radar,
  Route,
  Satellite,
} from "lucide-react";

import type { Complaint, TransparencyReport } from "@/types";
import type { PredictedRisk } from "@/lib/predictiveAgents";
import ClusterIntelligencePanel from "@/components/civic/ClusterIntelligencePanel";
import { getSlaBadge } from "@/lib/utils/dashboardUtils";
import { formatDate, toneClass } from "@/lib/utils/formatters";

const RealCityMap = dynamic(() => import("@/components/civic/RealCityMap"), {
  ssr: false,
  loading: () => (
    <div className="intelligence-map-loading">
      <span>Loading city map...</span>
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

type Tone = "neutral" | "brand" | "success" | "warning" | "critical";

function isOpenComplaint(complaint: Complaint) {
  return !["Resolved", "Citizen Verified", "Closed"].includes(complaint.status);
}

function toneForPriority(priority: Complaint["priority"]): Tone {
  if (priority === "Critical") return "critical";
  if (priority === "High") return "warning";
  if (priority === "Medium") return "brand";
  return "neutral";
}

function coordinateLabel(complaint: Complaint) {
  return `${complaint.latitude.toFixed(5)}, ${complaint.longitude.toFixed(5)}`;
}

function buildCoordinateHotspots(complaints: Complaint[]) {
  const grouped = complaints.reduce<Record<string, Complaint[]>>((acc, complaint) => {
    const key = `${complaint.latitude.toFixed(3)},${complaint.longitude.toFixed(3)}`;
    acc[key] = acc[key] ?? [];
    acc[key].push(complaint);
    return acc;
  }, {});

  return Object.entries(grouped)
    .map(([key, group]) => {
      const highest = [...group].sort(
        (a, b) => b.severityScore - a.severityScore
      )[0];

      return {
        key,
        label: coordinateLabel(highest),
        ward: highest.ward,
        locationText: highest.locationText,
        count: group.length,
        openCount: group.filter(isOpenComplaint).length,
        severity: highest.severityScore,
        representativeId: highest.id,
        issueLabel: highest.issueLabel,
      };
    })
    .sort((a, b) => b.openCount - a.openCount || b.severity - a.severity)
    .slice(0, 4);
}

function InsightCard({
  icon,
  label,
  value,
  helper,
  tone = "neutral",
}: {
  icon: ReactNode;
  label: string;
  value: string | number;
  helper: string;
  tone?: Tone;
}) {
  return (
    <div className={`intelligence-insight ${tone}`}>
      <div className="intelligence-insight-icon">{icon}</div>
      <span>{label}</span>
      <strong>{value}</strong>
      <p>{helper}</p>
    </div>
  );
}

export default function CityIntelligenceDashboard({
  complaints,
  report,
  slaRisk,
  criticalOpen,
  predictedRisks,
  onSelectComplaint,
}: CityIntelligenceDashboardProps) {
  const [selectedSpotId, setSelectedSpotId] = useState<string | null>(
    complaints[0]?.id ?? null
  );

  const activeComplaints = useMemo(
    () => complaints.filter(isOpenComplaint),
    [complaints]
  );
  const selectedSpot =
    complaints.find((complaint) => complaint.id === selectedSpotId) ??
    complaints[0] ??
    null;

  const topWard = report.wardReports[0];
  const topIssue = report.topIssues[0];
  const coordinateHotspots = useMemo(
    () => buildCoordinateHotspots(complaints),
    [complaints]
  );
  const exactGpsCount = complaints.filter(
    (complaint) => complaint.locationSource === "device"
  ).length;
  const openCriticalOrSla = new Set([
    ...criticalOpen.map((complaint) => complaint.id),
    ...slaRisk.map((complaint) => complaint.id),
  ]).size;

  const selectComplaint = (id: string) => {
    setSelectedSpotId(id);
    onSelectComplaint(id);
  };

  return (
    <section className="intelligence-dashboard">
      <div className="intelligence-command">
        <div>
          <span className="system-label">City intelligence layer</span>
          <h2>Live complaint spots and predictive risk</h2>
          <p>
            Exact complaint coordinates, ward hotspots, SLA flashpoints, and
            forecasted civic risk zones for Greater Chennai operations.
          </p>
        </div>

        <div className="intelligence-command-meta">
          <span className="badge success">{exactGpsCount} GPS locked</span>
          <span className="badge warning">{predictedRisks.length} forecasts</span>
          <span className="badge neutral">{activeComplaints.length} open</span>
        </div>
      </div>

      <div className="intelligence-kpi-grid">
        <InsightCard
          icon={<MapPinned size={18} />}
          label="Exact complaint spots"
          value={complaints.length}
          helper={`${exactGpsCount} received from device GPS, ${
            complaints.length - exactGpsCount
          } mapped from civic reference data.`}
          tone="brand"
        />
        <InsightCard
          icon={<AlertTriangle size={18} />}
          label="Urgent field attention"
          value={openCriticalOrSla}
          helper={`${criticalOpen.length} critical open, ${slaRisk.length} SLA flashpoint(s).`}
          tone={openCriticalOrSla > 0 ? "critical" : "success"}
        />
        <InsightCard
          icon={<Layers3 size={18} />}
          label="Top issue pattern"
          value={topIssue?.label ?? "No data"}
          helper={topIssue ? `${topIssue.count} report(s) in this category.` : "No complaint category detected yet."}
          tone="warning"
        />
        <InsightCard
          icon={<Radar size={18} />}
          label="Hotspot ward"
          value={topWard?.ward ?? "No data"}
          helper={topWard ? `${topWard.pending} pending and ${topWard.critical} critical.` : "No ward pressure detected yet."}
          tone="brand"
        />
      </div>

      <div className="intelligence-workspace">
        <div className="intelligence-map-column">
          <div className="intelligence-map-card">
            <div className="intelligence-map-header">
              <div>
                <span className="system-label">GIS operations map</span>
                <h3>Complaint pins by exact coordinate</h3>
              </div>
              <span className="badge neutral">Leaflet + Supabase data</span>
            </div>

            <div className="intelligence-map-shell">
              <RealCityMap
                complaints={complaints}
                predictedRisks={predictedRisks}
                selectedComplaintId={selectedSpot?.id}
                onSelectComplaint={selectComplaint}
              />
            </div>

            <div className="intelligence-map-legend">
              <span><i className="legend-dot critical" />Critical</span>
              <span><i className="legend-dot warning" />High</span>
              <span><i className="legend-dot brand" />Medium / active</span>
              <span><i className="legend-ring" />Forecast zone</span>
            </div>
          </div>

          <div className="intelligence-hotspots">
            {coordinateHotspots.map((hotspot) => (
              <button
                key={hotspot.key}
                className="intelligence-hotspot-card"
                type="button"
                onClick={() => selectComplaint(hotspot.representativeId)}
              >
                <Crosshair size={16} />
                <div>
                  <strong>{hotspot.label}</strong>
                  <span>{hotspot.ward}</span>
                  <p>{hotspot.issueLabel} near {hotspot.locationText}</p>
                </div>
                <span className="badge warning">{hotspot.openCount} open</span>
              </button>
            ))}
          </div>
        </div>

        <aside className="intelligence-side-panel">
          <div className="card intelligence-selected-spot">
            <div className="section-head">
              <div>
                <span className="system-label">Selected complaint spot</span>
                <h3>{selectedSpot?.issueLabel ?? "No complaint selected"}</h3>
              </div>
              <Satellite size={18} color="var(--brand)" />
            </div>

            {!selectedSpot ? (
              <p className="text-muted">Complaint spots will appear here after data loads.</p>
            ) : (
              <>
                <div className="selected-coordinate">
                  <strong>{coordinateLabel(selectedSpot)}</strong>
                  <span>
                    {selectedSpot.locationSource === "device"
                      ? "Citizen GPS coordinate"
                      : "Mapped civic reference coordinate"}
                  </span>
                </div>

                <dl className="spot-details">
                  <div>
                    <dt>Location</dt>
                    <dd>{selectedSpot.locationText}</dd>
                  </div>
                  <div>
                    <dt>Ward</dt>
                    <dd>{selectedSpot.ward}</dd>
                  </div>
                  <div>
                    <dt>Department</dt>
                    <dd>{selectedSpot.departmentName}</dd>
                  </div>
                  <div>
                    <dt>SLA deadline</dt>
                    <dd>{formatDate(selectedSpot.slaDeadline)}</dd>
                  </div>
                </dl>

                <div className="selected-spot-actions">
                  <span className={`badge ${toneClass(selectedSpot.priority)}`}>
                    {selectedSpot.priority}
                  </span>
                  <span className={`badge ${getSlaBadge(selectedSpot).tone}`}>
                    {getSlaBadge(selectedSpot).label}
                  </span>
                  <span className="badge neutral">{selectedSpot.status}</span>
                </div>
              </>
            )}
          </div>

          <div className="card intelligence-feed-card">
            <div className="section-head">
              <div>
                <span className="system-label">Spot ledger</span>
                <h3>Latest complaint coordinates</h3>
              </div>
              <Route size={18} color="var(--warning)" />
            </div>

            <div className="intelligence-spot-list">
              {complaints.length === 0 ? (
                <p className="text-muted">No complaint coordinates available.</p>
              ) : (
                complaints.slice(0, 8).map((complaint) => {
                  const isSelected = selectedSpot?.id === complaint.id;

                  return (
                    <button
                      key={complaint.id}
                      className={`intelligence-spot-row ${isSelected ? "active" : ""}`}
                      type="button"
                      onClick={() => selectComplaint(complaint.id)}
                    >
                      <span className={`spot-severity ${toneForPriority(complaint.priority)}`} />
                      <div>
                        <strong>{complaint.issueLabel}</strong>
                        <p>{coordinateLabel(complaint)}</p>
                        <small>
                          {complaint.ward} · {complaint.departmentName}
                        </small>
                      </div>
                      <span className={`badge ${toneClass(complaint.priority)}`}>
                        {complaint.severityScore}
                      </span>
                    </button>
                  );
                })
              )}
            </div>
          </div>
        </aside>
      </div>

      <div className="intelligence-analysis-grid">
        <div className="card intelligence-feed-card">
          <div className="section-head">
            <div>
              <span className="system-label">Predictive agent</span>
              <h3>Next 12-48 hour risk zones</h3>
            </div>
            <Activity size={18} color="var(--warning)" />
          </div>

          <div className="prediction-list">
            {predictedRisks.length === 0 ? (
              <p className="text-muted">No risk zones detected.</p>
            ) : (
              predictedRisks.map((risk) => (
                <div className="prediction-item" key={risk.id}>
                  <div>
                    <strong>{risk.label}</strong>
                    <span>{risk.ward} · {risk.latitude.toFixed(5)}, {risk.longitude.toFixed(5)}</span>
                    <p>{risk.reason}</p>
                  </div>
                  <span className="badge warning">{risk.riskScore}/100</span>
                </div>
              ))
            )}
          </div>
        </div>

        <ClusterIntelligencePanel
          complaints={complaints}
          onSelectComplaint={selectComplaint}
        />

        <div className="card intelligence-feed-card">
          <div className="section-head">
            <div>
              <span className="system-label">SLA flashpoints</span>
              <h3>Complaints needing escalation watch</h3>
            </div>
            <AlertTriangle size={18} color="var(--critical)" />
          </div>

          <div className="intelligence-spot-list compact">
            {slaRisk.length === 0 ? (
              <p className="text-muted">No current SLA risk zones.</p>
            ) : (
              slaRisk.map((complaint) => {
                const sla = getSlaBadge(complaint);

                return (
                  <button
                    key={complaint.id}
                    className="intelligence-spot-row"
                    type="button"
                    onClick={() => selectComplaint(complaint.id)}
                  >
                    <span className="spot-severity critical" />
                    <div>
                      <strong>{complaint.issueLabel}</strong>
                      <p>{coordinateLabel(complaint)}</p>
                      <small>{complaint.ward} · {complaint.departmentName}</small>
                    </div>
                    <span className={`badge ${sla.tone}`}>{sla.label}</span>
                  </button>
                );
              })
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
