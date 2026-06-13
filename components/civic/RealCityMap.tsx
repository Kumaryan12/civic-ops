// components/civic/RealCityMap.tsx
"use client";

import { MapContainer, TileLayer, CircleMarker, Popup, ZoomControl } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import type { Complaint } from "@/types";
import type { PredictedRisk } from "@/lib/predictiveAgents";

interface RealCityMapProps {
  complaints: Complaint[];
  predictedRisks: PredictedRisk[];
  onSelectComplaint: (id: string) => void;
}

// Helper to extract true lat/lng, or generate a deterministic mock coordinate
const getLatLng = (item: any): [number, number] => {
  if (item.latitude && item.longitude) return [item.latitude, item.longitude];
  
  // Deterministic mock coordinate generation centered near Chennai, India
  let hash = 0;
  const str = item.id || item.ward || "demo";
  for (let i = 0; i < str.length; i++) {
    hash = str.charCodeAt(i) + ((hash << 5) - hash);
  }
  
  const lat = 13.0827 + (hash % 100) / 2500;
  const lng = 80.2707 + ((hash >> 3) % 100) / 2500;
  return [lat, lng];
};

export default function RealCityMap({ complaints, predictedRisks, onSelectComplaint }: RealCityMapProps) {
  // Center map view on Chennai
  const center: [number, number] = [13.0827, 80.2707];

  return (
    <MapContainer 
      center={center} 
      zoom={13} 
      style={{ height: "100%", width: "100%", background: "var(--bg-soft)", zIndex: 1 }}
      zoomControl={false}
    >
      {/* CARTO Dark Matter Base Map - No API Key Required */}
      <TileLayer
        attribution='&copy; <a href="https://carto.com/">CARTO</a>'
        url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
      />
      
      <ZoomControl position="bottomright" />

      {/* Render Active Operations */}
      {complaints.map(complaint => {
        const isCritical = complaint.priority === "Critical" || complaint.priority === "High";
        const color = isCritical ? "#e11d48" : "#0ea5e9";
        
        return (
          <CircleMarker
            key={complaint.id}
            center={getLatLng(complaint)}
            radius={6 + (complaint.severityScore / 15)}
            pathOptions={{ color, fillColor: color, fillOpacity: 0.6, weight: 2 }}
            eventHandlers={{
              click: () => onSelectComplaint(complaint.id),
            }}
          >
            <Popup className="dark-popup">
              <strong style={{ color: "#0f172a", fontSize: "14px", display: "block", marginBottom: "4px" }}>
                {complaint.issueLabel}
              </strong>
              <span style={{ color: "#475569", fontSize: "12px", fontFamily: "monospace" }}>
                {complaint.ward} &bull; {complaint.departmentName}
              </span>
            </Popup>
          </CircleMarker>
        )
      })}

      {/* Render AI Forecasted Risks */}
      {predictedRisks.map(risk => (
        <CircleMarker
          key={risk.id}
          center={getLatLng(risk)}
          radius={12 + (risk.riskScore / 10)}
          pathOptions={{ 
            color: "#f59e0b", 
            fillColor: "#f59e0b", 
            fillOpacity: 0.15, 
            weight: 2, 
            dashArray: "4 4" 
          }}
        >
          <Popup>
            <strong style={{ color: "#0f172a", fontSize: "14px", display: "block", marginBottom: "4px" }}>
              AI Risk: {risk.label}
            </strong>
            <span style={{ color: "#b45309", fontSize: "12px", fontWeight: "bold" }}>
              Score: {risk.riskScore}/100
            </span>
          </Popup>
        </CircleMarker>
      ))}
    </MapContainer>
  )
}