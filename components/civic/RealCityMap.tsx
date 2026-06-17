// components/civic/RealCityMap.tsx
"use client";

import { useEffect, useMemo } from "react";
import type { LatLngBoundsExpression } from "leaflet";
import {
  CircleMarker,
  LayerGroup,
  LayersControl,
  MapContainer,
  Popup,
  ScaleControl,
  TileLayer,
  Tooltip,
  ZoomControl,
  useMap,
} from "react-leaflet";
import "leaflet/dist/leaflet.css";
import type { Complaint } from "@/types";
import type { PredictedRisk } from "@/lib/predictiveAgents";

interface RealCityMapProps {
  complaints: Complaint[];
  predictedRisks: PredictedRisk[];
  selectedComplaintId?: string | null;
  onSelectComplaint: (id: string) => void;
}

type MappablePoint = {
  id?: string;
  ward?: string;
  latitude?: number;
  longitude?: number;
};

function getLatLng(item: MappablePoint): [number, number] {
  if (Number.isFinite(item.latitude) && Number.isFinite(item.longitude)) {
    return [item.latitude as number, item.longitude as number];
  }
  
  // Deterministic fallback only for forecast objects without coordinates.
  let hash = 0;
  const str = item.id || item.ward || "demo";
  for (let i = 0; i < str.length; i++) {
    hash = str.charCodeAt(i) + ((hash << 5) - hash);
  }
  
  const lat = 13.0827 + (hash % 100) / 2500;
  const lng = 80.2707 + ((hash >> 3) % 100) / 2500;
  return [lat, lng];
}

function getComplaintColor(complaint: Complaint) {
  if (complaint.priority === "Critical") return "#e11d48";
  if (complaint.priority === "High") return "#f59e0b";
  if (complaint.status === "Resolved") return "#10b981";
  return "#0ea5e9";
}

function FitMapToPoints({ points }: { points: Array<[number, number]> }) {
  const map = useMap();

  useEffect(() => {
    if (points.length === 0) return;

    if (points.length === 1) {
      map.setView(points[0], 15, { animate: true });
      return;
    }

    map.fitBounds(points as LatLngBoundsExpression, {
      padding: [36, 36],
      maxZoom: 15,
      animate: true,
    });
  }, [map, points]);

  return null;
}

function LocateSelectedComplaint({
  complaint,
}: {
  complaint: Complaint | null;
}) {
  const map = useMap();

  useEffect(() => {
    if (!complaint) return;

    const point = getLatLng(complaint);

    map.flyTo(point, Math.max(map.getZoom(), 16), {
      animate: true,
      duration: 0.75,
    });
  }, [complaint, map]);

  return null;
}

export default function RealCityMap({
  complaints,
  predictedRisks,
  selectedComplaintId = null,
  onSelectComplaint,
}: RealCityMapProps) {
  const center: [number, number] = [13.0827, 80.2707];
  const complaintPoints = useMemo(
    () => complaints.map((complaint) => getLatLng(complaint)),
    [complaints]
  );
  const riskPoints = useMemo(
    () => predictedRisks.map((risk) => getLatLng(risk)),
    [predictedRisks]
  );
  const allPoints = useMemo(
    () => [...complaintPoints, ...riskPoints],
    [complaintPoints, riskPoints]
  );
  const selectedComplaint = useMemo(
    () =>
      selectedComplaintId
        ? complaints.find((complaint) => complaint.id === selectedComplaintId) ??
          null
        : null,
    [complaints, selectedComplaintId]
  );

  return (
    <MapContainer 
      center={center} 
      zoom={13} 
      style={{ height: "100%", width: "100%", background: "var(--bg-soft)", zIndex: 1 }}
      zoomControl={false}
      scrollWheelZoom
      doubleClickZoom
      dragging
      touchZoom
      preferCanvas
    >
      <LayersControl position="topright">
        <LayersControl.BaseLayer checked name="Dark operations map">
          <TileLayer
            attribution='&copy; <a href="https://carto.com/">CARTO</a>'
            url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
          />
        </LayersControl.BaseLayer>
        <LayersControl.BaseLayer name="Street map">
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
        </LayersControl.BaseLayer>
      </LayersControl>
      
      <ZoomControl position="bottomright" />
      <ScaleControl position="bottomleft" />
      <FitMapToPoints points={allPoints} />
      <LocateSelectedComplaint complaint={selectedComplaint} />

      <LayersControl.Overlay checked name="Active complaints">
        <LayerGroup>
          {complaints.map((complaint) => {
            const color = getComplaintColor(complaint);
            const centerPoint = getLatLng(complaint);
            const isSelected = complaint.id === selectedComplaintId;
            
            return (
              <LayerGroup key={complaint.id}>
                {isSelected && (
                  <CircleMarker
                    center={centerPoint}
                    radius={30}
                    interactive={false}
                    pathOptions={{
                      className: "selected-map-glow",
                      color,
                      fillColor: color,
                      fillOpacity: 0.18,
                      opacity: 0.9,
                      weight: 2,
                    }}
                  />
                )}

                <CircleMarker
                  center={centerPoint}
                  radius={Math.max(
                    isSelected ? 12 : 7,
                    Math.min(isSelected ? 22 : 18, 6 + complaint.severityScore / 12)
                  )}
                  pathOptions={{
                    className: isSelected ? "selected-map-pin" : undefined,
                    color: isSelected ? "#f8fafc" : color,
                    fillColor: color,
                    fillOpacity: isSelected ? 0.95 : 0.68,
                    weight: isSelected ? 4 : 2,
                  }}
                  eventHandlers={{
                    click: () => onSelectComplaint(complaint.id),
                    mouseover: (event) => event.target.openTooltip(),
                  }}
                >
                  <Tooltip direction="top" offset={[0, -4]} opacity={0.95}>
                    <strong>{complaint.issueLabel}</strong>
                    <br />
                    {complaint.priority} · {complaint.status}
                  </Tooltip>
                  <Popup className="dark-popup" minWidth={220}>
                    <strong style={{ color: "#0f172a", fontSize: "14px", display: "block", marginBottom: "6px" }}>
                      {complaint.issueLabel}
                    </strong>
                    <span style={{ color: "#475569", fontSize: "12px", display: "block", marginBottom: "6px" }}>
                      {complaint.departmentName}
                    </span>
                    <span style={{ color: "#475569", fontSize: "12px", fontFamily: "monospace", display: "block", marginBottom: "6px" }}>
                      {centerPoint[0].toFixed(5)}, {centerPoint[1].toFixed(5)}
                    </span>
                    <span style={{ color: "#475569", fontSize: "12px", display: "block", marginBottom: "6px" }}>
                      {complaint.locationSource === "device"
                        ? `GPS locked${
                            complaint.locationAccuracy
                              ? ` · ±${Math.round(complaint.locationAccuracy)}m`
                              : ""
                          }`
                        : "Mapped from ward reference point"}
                    </span>
                    <span style={{ color: "#334155", fontSize: "12px", display: "block", marginBottom: "10px" }}>
                      {complaint.ward} · {complaint.priority} · {complaint.status}
                    </span>
                    <button
                      type="button"
                      onClick={() => onSelectComplaint(complaint.id)}
                      style={{
                        border: "1px solid #cbd5e1",
                        borderRadius: "6px",
                        background: "#f8fafc",
                        color: "#0f172a",
                        padding: "6px 9px",
                        cursor: "pointer",
                        fontSize: "12px",
                        fontWeight: 700,
                      }}
                    >
                      Open complaint
                    </button>
                  </Popup>
                </CircleMarker>
              </LayerGroup>
            );
          })}
        </LayerGroup>
      </LayersControl.Overlay>

      <LayersControl.Overlay checked name="Predicted risk zones">
        <LayerGroup>
          {predictedRisks.map((risk) => (
            <CircleMarker
              key={risk.id}
              center={getLatLng(risk)}
              radius={Math.max(14, 12 + risk.riskScore / 8)}
              pathOptions={{ 
                color: "#f59e0b", 
                fillColor: "#f59e0b", 
                fillOpacity: 0.16, 
                weight: 2, 
                dashArray: "4 4" 
              }}
            >
              <Tooltip direction="top" offset={[0, -4]} opacity={0.95}>
                {risk.label} · Risk {risk.riskScore}/100
              </Tooltip>
              <Popup>
                <strong style={{ color: "#0f172a", fontSize: "14px", display: "block", marginBottom: "4px" }}>
                  Risk Zone: {risk.label}
                </strong>
                <span style={{ color: "#b45309", fontSize: "12px", fontWeight: "bold", display: "block", marginBottom: "6px" }}>
                  Score: {risk.riskScore}/100
                </span>
                <span style={{ color: "#475569", fontSize: "12px", display: "block" }}>
                  {risk.recommendedAction}
                </span>
              </Popup>
            </CircleMarker>
          ))}
        </LayerGroup>
      </LayersControl.Overlay>

      <div
        style={{
          position: "absolute",
          left: "12px",
          bottom: "28px",
          zIndex: 500,
          display: "flex",
          gap: "8px",
          flexWrap: "wrap",
          pointerEvents: "none",
        }}
      >
        <span className="badge neutral">{complaints.length} complaints</span>
        <span className="badge warning">{predictedRisks.length} risk zones</span>
      </div>
    </MapContainer>
  );
}
