import type { ChangeEvent } from "react";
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
            <label htmlFor="locationText">Location</label>
            <select
              id="locationText"
              className="select"
              value={form.locationText}
              onChange={(event) =>
                setForm({ ...form, locationText: event.currentTarget.value })
              }
            >
              {WARD_LOCATIONS.map((ward) => (
                <option key={`${ward.key}-${ward.ward}`} value={ward.key}>
                  {ward.key} · {ward.ward}
                </option>
              ))}
            </select>
          </div>

          <div className="field">
            <label htmlFor="description">Issue details</label>
            <textarea
              id="description"
              className="textarea"
              value={form.description}
              placeholder="Example: Garbage has not been collected near Sector 14 market for 5 days."
              onChange={(event) =>
                setForm({ ...form, description: event.currentTarget.value })
              }
            />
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

          <button className="btn" onClick={onSubmitComplaint}>
            Submit complaint
          </button>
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