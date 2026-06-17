"use client";

import { useState, type ChangeEvent } from "react";
import type { Complaint, ComplaintInput } from "@/types";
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
  const [showCoordinateEditor, setShowCoordinateEditor] = useState(false);

  const hasGps =
    typeof form.latitude === "number" && typeof form.longitude === "number";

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

  const useCurrentLocation = () => {
    if (!navigator.geolocation) {
      setLocationMessage("Location access is not supported on this device.");
      return;
    }

    setIsLocating(true);
    setLocationMessage("Detecting your current location...");

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const { latitude, longitude, accuracy } = position.coords;

        setForm({
          ...form,
          latitude,
          longitude,
          locationAccuracy: accuracy,
          locationSource: "device",
          locationText: "Device GPS location",
        });

        setLocationMessage(
          `Location captured. Chennai ward will be matched after submission. Accuracy: ${Math.round(
            accuracy
          )} meters.`
        );

        setIsLocating(false);
      },
      () => {
        setLocationMessage(
          "Could not access location. Please allow location permission and try again."
        );
        setIsLocating(false);
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 0,
      }
    );
  };

  const updateTestCoordinate = (
    key: "latitude" | "longitude",
    value: string
  ) => {
    const parsed = Number(value);

    setForm({
      ...form,
      [key]: Number.isFinite(parsed) ? parsed : undefined,
      locationAccuracy: undefined,
      locationSource: "manual",
      locationText: form.locationText || "Test coordinates",
    });

    setLocationMessage(
      "Testing coordinates set. Use current location again to replace them with device GPS."
    );
  };

  return (
    <section className="grid two">
      <div className="card real-card">
        <div className="section-head">
          <div>
            <span className="system-label">New Complaint</span>
            <h2>Report civic issue</h2>
          </div>
        </div>

        <div className="form-grid">
          <div className="field">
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

          <div className="field">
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

          <div className="field">
            <label htmlFor="description">Issue details</label>
            <textarea
              id="description"
              className="textarea"
              value={form.description}
              placeholder="Example: Garbage has not been collected for 5 days and bad smell is spreading."
              onChange={(event) =>
                setForm({ ...form, description: event.currentTarget.value })
              }
            />
          </div>

          <div className="field">
            <label>Current location</label>

            <div className={`gps-box ${hasGps ? "gps-active" : ""}`}>
              <button
                className="btn secondary"
                type="button"
                onClick={useCurrentLocation}
                disabled={isLocating}
              >
                {isLocating ? "Detecting..." : "Use current location"}
              </button>
              <button
                className="btn secondary"
                type="button"
                onClick={() => setShowCoordinateEditor((current) => !current)}
              >
                Edit coordinates for testing
              </button>

              {locationMessage && <p className="small">{locationMessage}</p>}

              {showCoordinateEditor && (
                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
                    gap: "10px",
                    marginTop: "12px",
                  }}
                >
                  <div className="field" style={{ margin: 0 }}>
                    <label htmlFor="testLatitude">Latitude</label>
                    <input
                      id="testLatitude"
                      className="input"
                      type="number"
                      step="0.000001"
                      value={form.latitude ?? ""}
                      placeholder="13.041800"
                      onChange={(event) =>
                        updateTestCoordinate(
                          "latitude",
                          event.currentTarget.value
                        )
                      }
                    />
                  </div>

                  <div className="field" style={{ margin: 0 }}>
                    <label htmlFor="testLongitude">Longitude</label>
                    <input
                      id="testLongitude"
                      className="input"
                      type="number"
                      step="0.000001"
                      value={form.longitude ?? ""}
                      placeholder="80.234100"
                      onChange={(event) =>
                        updateTestCoordinate(
                          "longitude",
                          event.currentTarget.value
                        )
                      }
                    />
                  </div>
                </div>
              )}

              {hasGps && (
                <div className="gps-details">
                  <span className="badge success">
                    {form.locationSource === "manual"
                      ? "Test coordinates"
                      : "GPS captured"}
                  </span>
                  <p className="small">
                    {form.latitude?.toFixed(5)}, {form.longitude?.toFixed(5)}
                    {form.locationAccuracy
                      ? ` · Accuracy: ${Math.round(form.locationAccuracy)}m`
                      : ""}
                  </p>
                </div>
              )}

              {!hasGps && (
                <p className="small">
                  Location is required. Please use current location before
                  submitting.
                </p>
              )}
            </div>
          </div>

          <div className="field">
            <label htmlFor="imageUpload">Photo evidence</label>

            <div className="upload-box">
              <input
                id="imageUpload"
                className="file-input"
                type="file"
                accept="image/*"
                onChange={handleImageUpload}
              />

              <span>Optional · max 2 MB</span>
            </div>

            {form.imageUrl && (
              <div className="upload-preview">
                <img src={form.imageUrl} alt="Uploaded complaint evidence" />

                <button
                  className="btn secondary"
                  type="button"
                  onClick={() => setForm({ ...form, imageUrl: "" })}
                >
                  Remove image
                </button>
              </div>
            )}
          </div>

          <button
            className="btn"
            onClick={onSubmitComplaint}
            disabled={!hasGps || !form.description.trim()}
          >
            Submit complaint
          </button>

          {!hasGps && (
            <p className="small">
              Complaint submission requires GPS location.
            </p>
          )}
        </div>
      </div>

      <div className="card real-card">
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
