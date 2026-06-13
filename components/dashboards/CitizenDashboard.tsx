"use client";

import { useState, type ChangeEvent } from "react";
import type { Complaint, ComplaintInput } from "@/types";
import { WARD_LOCATIONS } from "@/lib/data";
import ComplaintLookupPanel from "@/components/ComplaintLookupPanel";

interface CitizenDashboardProps {
  form: ComplaintInput;
  setForm: (form: ComplaintInput) => void;
  complaints: Complaint[];
  selectedComplaint: Complaint | null;
  lastCreatedId: string | null;
  onSubmitComplaint: () => void | Promise<void>;
  onSelectComplaint: (id: string) => void;
  onVerifyComplaint: () => void;
  onRejectComplaint: () => void;
}

const QUICK_PROMPTS = [
  "Deep pothole causing traffic hazard",
  "Garbage not collected for 3+ days",
  "Streetlight is completely dead",
  "Continuous water pipe leakage",
  "Open manhole cover on the pavement",
];

function fileToDataUrl(file: File) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();

    reader.onload = () => {
      if (typeof reader.result === "string") resolve(reader.result);
      else reject(new Error("Could not read image file."));
    };

    reader.onerror = () => reject(new Error("Could not read image file."));
    reader.readAsDataURL(file);
  });
}

export default function CitizenDashboard({
  form,
  setForm,
  complaints,
  selectedComplaint,
  onSubmitComplaint,
  onSelectComplaint,
  onVerifyComplaint,
  onRejectComplaint,
}: CitizenDashboardProps) {
  const [isLocating, setIsLocating] = useState(false);
  const [locationMessage, setLocationMessage] = useState("");

  const handleImageUpload = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.currentTarget.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      alert("Please upload an image file.");
      return;
    }

    if (file.size > 2 * 1024 * 1024) {
      alert("Please upload an image smaller than 2 MB.");
      return;
    }

    const imageUrl = await fileToDataUrl(file);

    setForm({
      ...form,
      imageUrl,
      imageHint: form.imageHint || `Citizen uploaded image: ${file.name}`,
    });
  };

  const handleQuickPrompt = (prompt: string) => {
    const currentText = form.description?.trim() || "";
    const newText = currentText ? `${currentText}\n\n${prompt}` : prompt;
    setForm({ ...form, description: newText });
  };

  // Your exact GPS logic
  const useCurrentLocation = () => {
    if (!navigator.geolocation) {
      setLocationMessage("Location access is not supported on this device.");
      return;
    }

    setIsLocating(true);
    setLocationMessage("Detecting satellite location...");

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const { latitude, longitude, accuracy } = position.coords;

        setForm({
          ...form,
          latitude,
          longitude,
          locationAccuracy: accuracy,
          locationSource: "device",
          locationText: "Current GPS location",
        });

        setLocationMessage(`Locked within ${Math.round(accuracy)}m radius.`);
        setIsLocating(false);
      },
      () => {
        setLocationMessage("Could not access location. Please select manually.");
        setIsLocating(false);
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 0,
      }
    );
  };

  const useManualLocation = (locationText: string) => {
    setForm({
      ...form,
      locationText,
      latitude: undefined,
      longitude: undefined,
      locationAccuracy: undefined,
      locationSource: "manual",
    });

    setLocationMessage("");
  };

  return (
    <section className="grid two" style={{ alignItems: "start" }}>
      {/* Left Column: Complaint Submission Form */}
      <div className="card" style={{ display: "flex", flexDirection: "column", gap: "24px" }}>
        <div>
          <span className="text-brand" style={{ fontSize: "11px", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.05em", display: "block", marginBottom: "6px" }}>
            New Report
          </span>
          <h2 style={{ margin: 0, fontSize: "24px" }}>Submit Civic Issue</h2>
          <p className="text-muted" style={{ margin: "6px 0 0", fontSize: "13px", lineHeight: "1.5" }}>
            Provide details, exact coordinates, and photographic evidence to dispatch a municipal team.
          </p>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
          
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: "16px" }}>
            <div className="field" style={{ marginBottom: 0 }}>
              <label htmlFor="citizenName">Name</label>
              <input
                id="citizenName"
                className="input"
                value={form.citizenName}
                placeholder="Optional"
                onChange={(event) =>
                  setForm({ ...form, citizenName: event.currentTarget.value })
                }
              />
            </div>

            <div className="field" style={{ marginBottom: 0 }}>
              <label htmlFor="citizenContact">Contact</label>
              <input
                id="citizenContact"
                className="input"
                value={form.citizenContact}
                placeholder="Phone or email"
                onChange={(event) =>
                  setForm({ ...form, citizenContact: event.currentTarget.value })
                }
              />
            </div>
          </div>

          <div className="field" style={{ marginBottom: 0 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", marginBottom: "8px" }}>
              <label htmlFor="locationText" style={{ marginBottom: 0 }}>Location (Ward or GPS)</label>
              
              <button 
                type="button"
                onClick={useCurrentLocation}
                disabled={isLocating}
                style={{ 
                  padding: "4px 10px", 
                  background: isLocating ? "var(--bg)" : "rgba(16, 185, 129, 0.1)", 
                  border: `1px solid ${isLocating ? "var(--border)" : "rgba(16, 185, 129, 0.3)"}`, 
                  borderRadius: "999px", 
                  color: isLocating ? "var(--muted)" : "var(--success)", 
                  fontSize: "11px", 
                  fontWeight: 600,
                  textTransform: "uppercase",
                  letterSpacing: "0.05em",
                  cursor: isLocating ? "not-allowed" : "pointer",
                  display: "flex",
                  alignItems: "center",
                  gap: "4px",
                  transition: "all 0.2s ease"
                }}
              >
                {isLocating ? (
                  <>
                    <span style={{ display: "inline-block", width: "10px", height: "10px", border: "2px solid var(--muted)", borderTopColor: "transparent", borderRadius: "50%", animation: "radar-spin 1s linear infinite" }} />
                    Detecting...
                  </>
                ) : (
                  <>
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polygon points="3 11 22 2 13 21 11 13 3 11"/></svg>
                    Use Device GPS
                  </>
                )}
              </button>
            </div>

            <div style={{ position: "relative" }}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--muted)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ position: "absolute", left: "14px", top: "50%", transform: "translateY(-50%)", pointerEvents: "none" }}>
                <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/>
              </svg>
              <select
                id="locationText"
                className="select"
                value={form.locationSource === "device" ? "Current GPS location" : form.locationText}
                onChange={(event) => useManualLocation(event.currentTarget.value)}
                style={{ paddingLeft: "40px", borderColor: form.locationSource === "device" ? "var(--success)" : "var(--border)" }}
              >
                {form.locationSource === "device" && (
                  <option value="Current GPS location">📍 Exact GPS Coordinates Captured</option>
                )}
                {WARD_LOCATIONS.map((ward) => (
                  <option key={`${ward.key}-${ward.ward}`} value={ward.key}>
                    {ward.key} &bull; {ward.ward}
                  </option>
                ))}
              </select>
            </div>

            {/* Live GPS Feedback UI */}
            {locationMessage && (
              <div style={{ 
                marginTop: "8px", 
                padding: "8px 12px", 
                background: form.locationSource === "device" ? "rgba(16, 185, 129, 0.05)" : "rgba(245, 158, 11, 0.05)",
                border: `1px solid ${form.locationSource === "device" ? "rgba(16, 185, 129, 0.2)" : "rgba(245, 158, 11, 0.2)"}`,
                borderRadius: "var(--radius-sm)",
                display: "flex", 
                alignItems: "center", 
                justifyContent: "space-between",
                gap: "8px" 
              }}>
                <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                  {form.locationSource === "device" ? (
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="var(--success)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>
                  ) : (
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="var(--warning)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
                  )}
                  <span style={{ fontSize: "12px", color: form.locationSource === "device" ? "var(--success)" : "var(--warning)" }}>
                    {locationMessage}
                  </span>
                </div>
                
                {typeof form.latitude === "number" && typeof form.longitude === "number" && (
                  <span style={{ fontFamily: "monospace", fontSize: "11px", color: "var(--muted)" }}>
                    {form.latitude.toFixed(5)}, {form.longitude.toFixed(5)}
                  </span>
                )}
              </div>
            )}
          </div>

          <div className="field" style={{ marginBottom: 0 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", marginBottom: "8px" }}>
              <label htmlFor="description" style={{ marginBottom: 0 }}>Issue details</label>
              <span className="text-muted" style={{ fontSize: "11px", textTransform: "uppercase", letterSpacing: "0.05em" }}>Quick Fill</span>
            </div>
            
            {/* Quick Prompts Row */}
            <div style={{ display: "flex", flexWrap: "wrap", gap: "8px", marginBottom: "12px" }}>
              {QUICK_PROMPTS.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  onClick={() => handleQuickPrompt(prompt)}
                  style={{
                    padding: "6px 10px",
                    background: "rgba(14, 165, 233, 0.05)",
                    border: "1px solid rgba(14, 165, 233, 0.2)",
                    borderRadius: "999px",
                    color: "var(--brand)",
                    fontSize: "12px",
                    cursor: "pointer",
                    transition: "all 0.15s ease",
                    display: "flex",
                    alignItems: "center",
                    gap: "4px"
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.background = "rgba(14, 165, 233, 0.1)";
                    e.currentTarget.style.borderColor = "var(--brand)";
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.background = "rgba(14, 165, 233, 0.05)";
                    e.currentTarget.style.borderColor = "rgba(14, 165, 233, 0.2)";
                  }}
                >
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
                  {prompt}
                </button>
              ))}
            </div>

            <textarea
              id="description"
              className="textarea"
              value={form.description}
              placeholder="Select a quick prompt, or describe the issue in your own words..."
              onChange={(event) =>
                setForm({ ...form, description: event.currentTarget.value })
              }
              style={{ minHeight: "120px" }}
            />
          </div>

          <div className="field" style={{ marginBottom: 0 }}>
            <label htmlFor="imageUpload">Photo evidence</label>

            {!form.imageUrl ? (
              <div 
                style={{ 
                  border: "1px dashed var(--border-focus)", 
                  borderRadius: "var(--radius-sm)", 
                  padding: "24px", 
                  textAlign: "center",
                  background: "var(--bg)",
                  transition: "border-color 0.15s ease"
                }}
                onMouseEnter={(e) => e.currentTarget.style.borderColor = "var(--brand)"}
                onMouseLeave={(e) => e.currentTarget.style.borderColor = "var(--border-focus)"}
              >
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="var(--muted)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ margin: "0 auto 8px" }}>
                  <rect x="3" y="3" width="18" height="18" rx="2" ry="2"/>
                  <circle cx="8.5" cy="8.5" r="1.5"/>
                  <polyline points="21 15 16 10 5 21"/>
                </svg>
                <input
                  id="imageUpload"
                  type="file"
                  accept="image/*"
                  onChange={handleImageUpload}
                  style={{ display: "block", width: "100%", fontSize: "13px", color: "var(--muted)", margin: "8px 0", cursor: "pointer" }}
                />
                <span className="text-muted" style={{ fontSize: "11px", letterSpacing: "0.02em" }}>OPTIONAL &bull; MAX 2MB (JPEG, PNG)</span>
              </div>
            ) : (
              <div style={{ position: "relative", borderRadius: "var(--radius-sm)", overflow: "hidden", border: "1px solid var(--border)" }}>
                <img 
                  src={form.imageUrl} 
                  alt="Uploaded complaint evidence" 
                  style={{ width: "100%", maxHeight: "240px", objectFit: "cover", display: "block" }} 
                />
                <button
                  className="btn secondary"
                  type="button"
                  onClick={() => setForm({ ...form, imageUrl: "" })}
                  style={{ position: "absolute", top: "12px", right: "12px", background: "rgba(15, 23, 42, 0.8)", border: "1px solid rgba(255,255,255,0.1)" }}
                >
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ marginRight: '4px' }}>
                    <path d="M3 6h18"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/><line x1="10" y1="11" x2="10" y2="17"/><line x1="14" y1="11" x2="14" y2="17"/>
                  </svg>
                  Remove
                </button>
              </div>
            )}
          </div>

          <button 
            className="btn primary" 
            onClick={onSubmitComplaint}
            style={{ width: "100%", marginTop: "8px", padding: "12px", fontSize: "14px", fontWeight: 600, display: "flex", justifyContent: "center", gap: "8px", cursor: "pointer" }}
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/>
            </svg>
            Submit Report
          </button>
        </div>
      </div>

      {/* Right Column: Tracking & Lookup Portal */}
      <div style={{ display: "flex", flexDirection: "column", height: "100%" }}>
        <ComplaintLookupPanel
          complaints={complaints}
          selectedComplaint={selectedComplaint}
          onSelectComplaint={onSelectComplaint}
          onVerify={onVerifyComplaint}
          onReject={onRejectComplaint}
        />
      </div>
    </section>
  );
}