"use client";

import { useMemo, useState } from "react";
import type { Complaint, ComplaintInput } from "@/types";

type ApiResult = {
  label: string;
  ok: boolean;
  status: number;
  data: unknown;
  at: string;
};

const sampleComplaint: ComplaintInput = {
  citizenName: "Backend Test Citizen",
  citizenContact: "test@example.com",
  description:
    "Open manhole near school main road. Children and vehicles are passing close to it, immediate safety risk.",
  locationText: "Main road near school",
  imageHint: "Uploaded image appears to show an open manhole hazard.",
  locationSource: "manual",
};

function getComplaintFromResult(data: unknown) {
  if (!data || typeof data !== "object") return null;

  const maybe = data as { complaint?: Complaint };
  return maybe.complaint ?? null;
}

function getComplaintsFromResult(data: unknown) {
  if (!data || typeof data !== "object") return null;

  const maybe = data as { complaints?: Complaint[] | null };
  return Array.isArray(maybe.complaints) ? maybe.complaints : null;
}

async function parseResponse(response: Response) {
  const text = await response.text();

  try {
    return text ? JSON.parse(text) : null;
  } catch {
    return text;
  }
}

export default function BackendTestPage() {
  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [selectedId, setSelectedId] = useState("");
  const [results, setResults] = useState<ApiResult[]>([]);
  const [isBusy, setIsBusy] = useState(false);

  const selectedComplaint = useMemo(() => {
    return complaints.find((complaint) => complaint.id === selectedId) ?? null;
  }, [complaints, selectedId]);

  const rememberResult = (result: ApiResult) => {
    setResults((current) => [result, ...current].slice(0, 8));

    const returnedComplaint = getComplaintFromResult(result.data);
    if (returnedComplaint) {
      setComplaints((current) => {
        const withoutCurrent = current.filter(
          (complaint) => complaint.id !== returnedComplaint.id
        );
        return [returnedComplaint, ...withoutCurrent];
      });
      setSelectedId(returnedComplaint.id);
    }

    const returnedComplaints = getComplaintsFromResult(result.data);
    if (returnedComplaints) {
      setComplaints(returnedComplaints);
      setSelectedId((current) => current || returnedComplaints[0]?.id || "");
    }
  };

  const callApi = async (
    label: string,
    path: string,
    init?: RequestInit
  ) => {
    setIsBusy(true);

    try {
      const response = await fetch(path, init);
      const data = await parseResponse(response);

      rememberResult({
        label,
        ok: response.ok,
        status: response.status,
        data,
        at: new Date().toLocaleTimeString(),
      });
    } catch (error) {
      rememberResult({
        label,
        ok: false,
        status: 0,
        data: error instanceof Error ? error.message : "Unknown error",
        at: new Date().toLocaleTimeString(),
      });
    } finally {
      setIsBusy(false);
    }
  };

  const selectedRequired = () => {
    if (selectedComplaint) return selectedComplaint;

    rememberResult({
      label: "Selection required",
      ok: false,
      status: 0,
      data: "Create or select a complaint first.",
      at: new Date().toLocaleTimeString(),
    });

    return null;
  };

  const patchComplaint = (
    label: string,
    endpoint: "status" | "escalate" | "closure" | "verify",
    body: Record<string, unknown> = {}
  ) => {
    const complaint = selectedRequired();
    if (!complaint) return;

    void callApi(label, `/api/complaints/${complaint.id}/${endpoint}`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        complaint,
        ...body,
      }),
    });
  };

  return (
    <main style={{ minHeight: "100vh", padding: "24px", maxWidth: "1280px", margin: "0 auto" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "16px", marginBottom: "24px" }}>
        <div>
          <span className="text-brand" style={{ fontSize: "12px", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.05em" }}>
            Backend Test Console
          </span>
          <h1 style={{ marginTop: "6px" }}>CivicOps API Smoke Tests</h1>
          <p className="text-muted" style={{ maxWidth: "760px" }}>
            Use this stripped-down page to exercise each backend route directly.
            Results appear as raw JSON so Supabase and LLM behavior is easy to inspect.
          </p>
        </div>

        <a className="btn secondary" href="/">
          Back to App
        </a>
      </div>

      <section className="card" style={{ marginBottom: "20px" }}>
        <h2 style={{ fontSize: "18px" }}>Endpoint Actions</h2>
        <div style={{ display: "flex", flexWrap: "wrap", gap: "10px", marginTop: "14px" }}>
          <button
            className="btn"
            disabled={isBusy}
            onClick={() => void callApi("GET /api/system/health", "/api/system/health")}
          >
            Health
          </button>
          <button
            className="btn"
            disabled={isBusy}
            onClick={() => void callApi("GET /api/complaints", "/api/complaints")}
          >
            Fetch Complaints
          </button>
          <button
            className="btn primary"
            disabled={isBusy}
            onClick={() =>
              void callApi("POST /api/agent/process-complaint", "/api/agent/process-complaint", {
                method: "POST",
                headers: {
                  "Content-Type": "application/json",
                },
                body: JSON.stringify({
                  ...sampleComplaint,
                  existingComplaints: complaints,
                }),
              })
            }
          >
            Create Sample Complaint
          </button>
          <button
            className="btn"
            disabled={isBusy}
            onClick={() => patchComplaint("PATCH status", "status")}
          >
            Advance Status
          </button>
          <button
            className="btn"
            disabled={isBusy}
            onClick={() => patchComplaint("PATCH escalate", "escalate")}
          >
            Escalate
          </button>
          <button
            className="btn"
            disabled={isBusy}
            onClick={() =>
              patchComplaint("PATCH closure", "closure", {
                closureNote:
                  "Backend test closure proof submitted. Issue barricaded and repaired.",
              })
            }
          >
            Submit Closure Proof
          </button>
          <button
            className="btn"
            disabled={isBusy}
            onClick={() => patchComplaint("PATCH verify", "verify", { action: "verify" })}
          >
            Citizen Verify
          </button>
          <button
            className="btn"
            disabled={isBusy}
            onClick={() => patchComplaint("PATCH reject", "verify", { action: "reject" })}
          >
            Citizen Reject
          </button>
          <button
            className="btn"
            disabled={isBusy}
            onClick={() =>
              void callApi("POST /api/reports/generate", "/api/reports/generate", {
                method: "POST",
                headers: {
                  "Content-Type": "application/json",
                },
                body: JSON.stringify({
                  complaints,
                }),
              })
            }
          >
            Generate Report
          </button>
        </div>
      </section>

      <div style={{ display: "grid", gridTemplateColumns: "minmax(260px, 0.7fr) minmax(0, 1.3fr)", gap: "20px", alignItems: "start" }}>
        <section className="card">
          <h2 style={{ fontSize: "18px" }}>Selected Complaint</h2>
          <select
            className="select"
            value={selectedId}
            onChange={(event) => setSelectedId(event.currentTarget.value)}
            style={{ margin: "12px 0" }}
          >
            <option value="">No complaint selected</option>
            {complaints.map((complaint) => (
              <option key={complaint.id} value={complaint.id}>
                {complaint.id} - {complaint.issueLabel}
              </option>
            ))}
          </select>

          {selectedComplaint ? (
            <div style={{ display: "grid", gap: "10px", fontSize: "13px" }}>
              <strong>{selectedComplaint.title}</strong>
              <span className="text-muted">Status: {selectedComplaint.status}</span>
              <span className="text-muted">Priority: {selectedComplaint.priority}</span>
              <span className="text-muted">Department: {selectedComplaint.departmentName}</span>
              <span className="text-muted">Escalation: {selectedComplaint.escalationLevel}</span>
              <span className="text-muted">
                Work order: {selectedComplaint.workOrder?.source ?? "template fallback"}
              </span>
              <span className="text-muted">
                Agent traces: {selectedComplaint.agentTrace.length}
              </span>
            </div>
          ) : (
            <p className="text-muted">Create or fetch a complaint to begin route tests.</p>
          )}
        </section>

        <section className="card">
          <h2 style={{ fontSize: "18px" }}>Latest Results</h2>
          {results.length === 0 ? (
            <p className="text-muted">No API calls yet.</p>
          ) : (
            <div style={{ display: "grid", gap: "14px", marginTop: "14px" }}>
              {results.map((result) => (
                <details
                  key={`${result.label}-${result.at}-${result.status}`}
                  open={results[0] === result}
                  style={{
                    border: "1px solid var(--border)",
                    borderRadius: "var(--radius-sm)",
                    background: "var(--bg)",
                    overflow: "hidden",
                  }}
                >
                  <summary style={{ padding: "12px", cursor: "pointer" }}>
                    <strong style={{ color: result.ok ? "var(--success)" : "var(--critical)" }}>
                      {result.ok ? "OK" : "FAIL"} {result.status}
                    </strong>{" "}
                    <span>{result.label}</span>{" "}
                    <span className="text-muted">{result.at}</span>
                  </summary>
                  <pre style={{ margin: 0, padding: "12px", overflowX: "auto", color: "var(--soft)", fontSize: "12px", lineHeight: 1.5 }}>
                    {JSON.stringify(result.data, null, 2)}
                  </pre>
                </details>
              ))}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
