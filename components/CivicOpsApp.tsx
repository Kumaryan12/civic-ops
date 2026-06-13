"use client";

import { useEffect, useMemo, useState } from "react";
import SupervisorDashboard from "@/components/SupervisorDashboard";
import WorkOrderCard from "@/components/WorkOrderCard";
import type { Complaint, ComplaintInput } from "@/types";
import { WARD_LOCATIONS, getSeedComplaints } from "@/lib/data";
import ComplaintLookupPanel from "@/components/ComplaintLookupPanel";
import {
  STATUS_FLOW,
  advanceComplaintStatus,
  buildTransparencyReport,
  escalateComplaint as runEscalationAgent,
  getHoursUntilDeadline,
  getSlaState,
  processComplaint,
} from "@/lib/agents";
import OrchestratorPanel from "@/components/OrchestratorPanel";
import DemoScenarioButtons from "@/components/DemoScenarioButtons";
import {
  buildPredictedRisks,
  runAutoEscalationAgent,
} from "@/lib/predictiveAgents";const STORAGE_KEY = "civicops-ai-complaints-v2";

type DashboardView =
  | "overview"
  | "citizen"
  | "admin"
  | "officer"
  | "supervisor"
  | "intelligence"
  | "governance";

const initialForm: ComplaintInput = {
  citizenName: "",
  citizenContact: "",
  description:
    "Garbage has not been collected near Sector 14 market for 5 days. Bad smell is spreading and many families are affected.",
  locationText: "Sector 14",
  imageHint: "",
};

function formatDate(value: string) {
  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(value));
}

function toneClass(value: string) {
  return value.toLowerCase().replace(/\s+/g, "-");
}

function isClosed(complaint: Complaint) {
  return ["Resolved", "Citizen Verified", "Closed"].includes(complaint.status);
}

function getSlaBadge(complaint: Complaint) {
  const state = getSlaState(complaint);
  const hours = getHoursUntilDeadline(complaint);

  if (state === "completed") {
    return {
      label: "Completed",
      tone: "success",
    };
  }

  if (state === "breached") {
    return {
      label: `Breached ${Math.abs(hours)}h ago`,
      tone: "critical",
    };
  }

  if (state === "at_risk") {
    return {
      label: `${hours}h left`,
      tone: "warning",
    };
  }

  return {
    label: `${hours}h left`,
    tone: "neutral",
  };
}

function getCoordinatePosition(latitude: number, longitude: number) {
  const lats = WARD_LOCATIONS.map((ward) => ward.latitude);
  const lngs = WARD_LOCATIONS.map((ward) => ward.longitude);

  const minLat = Math.min(...lats);
  const maxLat = Math.max(...lats);
  const minLng = Math.min(...lngs);
  const maxLng = Math.max(...lngs);

  const x =
    maxLng === minLng
      ? 50
      : ((longitude - minLng) / (maxLng - minLng)) * 74 + 12;

  const y =
    maxLat === minLat
      ? 50
      : (1 - (latitude - minLat) / (maxLat - minLat)) * 70 + 14;

  return {
    left: `${Math.max(8, Math.min(88, x))}%`,
    top: `${Math.max(8, Math.min(84, y))}%`,
  };
}

function getMapPosition(complaint: Complaint) {
  return getCoordinatePosition(complaint.latitude, complaint.longitude);
}

function buildReportText(complaints: Complaint[]) {
  const report = buildTransparencyReport(complaints);

  const topIssues = report.topIssues
    .map((item, index) => `${index + 1}. ${item.label}: ${item.count}`)
    .join("\n");

  const departments = report.departmentReports
    .map(
      (item, index) =>
        `${index + 1}. ${item.department}: ${item.total} total, ${
          item.pending
        } pending, ${item.efficiencyScore}/100 efficiency`
    )
    .join("\n");

  const wards = report.wardReports
    .map(
      (item, index) =>
        `${index + 1}. ${item.ward}: ${item.total} total, ${item.pending} pending, ${item.critical} critical`
    )
    .join("\n");

  const recommendations = report.recommendations
    .map((item, index) => `${index + 1}. ${item}`)
    .join("\n");

  return `CivicOps AI Transparency & Governance Report

Generated At: ${formatDate(report.generatedAt)}

Complaint Summary
Total Complaints: ${report.totalComplaints}
Resolved Complaints: ${report.resolvedComplaints}
Pending Complaints: ${report.pendingComplaints}
Critical Complaints: ${report.criticalComplaints}
Escalated Complaints: ${report.escalatedComplaints}
SLA Breached Complaints: ${report.slaBreachedComplaints}
SLA Compliance Rate: ${report.slaComplianceRate}%
Average Resolution Time: ${report.averageResolutionHours} hours

Top Civic Issues
${topIssues || "No issue data available"}

Ward Hotspots
${wards || "No ward data available"}

Department Performance
${departments || "No department data available"}

AI Governance Recommendations
${recommendations || "No recommendations available"}`;
}

export default function CivicOpsApp() {
  const [activeView, setActiveView] = useState<DashboardView>("overview");
  const [form, setForm] = useState<ComplaintInput>(initialForm);
  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [lastCreatedId, setLastCreatedId] = useState<string | null>(null);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);

      if (saved) {
        const parsed = JSON.parse(saved) as Complaint[];

        if (Array.isArray(parsed) && parsed.length > 0) {
          setComplaints(parsed);
          setSelectedId(parsed[0]?.id ?? null);
          return;
        }
      }

      const initial = getSeedComplaints();
      setComplaints(initial);
      setSelectedId(initial[0]?.id ?? null);
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(initial));
    } catch {
      const initial = getSeedComplaints();
      setComplaints(initial);
      setSelectedId(initial[0]?.id ?? null);
    }
  }, []);

  useEffect(() => {
    if (complaints.length > 0) {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(complaints));
    }
  }, [complaints]);

  const selectedComplaint = useMemo(() => {
    return complaints.find((item) => item.id === selectedId) ?? complaints[0] ?? null;
  }, [complaints, selectedId]);

  const report = useMemo(() => {
    return buildTransparencyReport(complaints);
  }, [complaints]);

  const reportText = useMemo(() => {
    return buildReportText(complaints);
  }, [complaints]);

  const predictedRisks = useMemo(() => {
  return buildPredictedRisks(complaints);
}, [complaints]);

  const criticalOpen = complaints.filter(
    (complaint) => complaint.priority === "Critical" && !isClosed(complaint)
  );

  const slaRisk = complaints.filter((complaint) => {
    const state = getSlaState(complaint);
    return !isClosed(complaint) && (state === "at_risk" || state === "breached");
  });

const submitComplaint = () => {
  if (!form.description.trim() || !form.locationText.trim()) {
    return;
  }

  const complaint = processComplaint(form, complaints);
  const updatedComplaints = runAutoEscalationAgent([complaint, ...complaints]);

  setComplaints(updatedComplaints);
  setSelectedId(complaint.id);
  setLastCreatedId(complaint.id);
  setActiveView("admin");
  setForm(initialForm);
};
  const progressComplaint = (id: string) => {
    setComplaints((current) =>
      current.map((item) => {
        if (item.id !== id) return item;
        return advanceComplaintStatus(item);
      })
    );
  };

  const escalateComplaint = (id: string) => {
    setComplaints((current) =>
      current.map((item) => {
        if (item.id !== id) return item;
        return runEscalationAgent(item);
      })
    );
  };

  const runAutomationScan = () => {
  const updatedComplaints = runAutoEscalationAgent(complaints);
  setComplaints(updatedComplaints);
  setActiveView("intelligence");
};

  const resetDemo = () => {
    const initial = getSeedComplaints();
    setComplaints(initial);
    setSelectedId(initial[0]?.id ?? null);
    setLastCreatedId(null);
    setActiveView("overview");
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(initial));
  };

  return (
    <main className="app-shell">
      <section className="hero">
        <div className="kicker">Agentic AI Hackathon 2026 · PS-10</div>

        <h1>CivicOps AI</h1>

        <p>
          An autonomous civic grievance and urban operations system that turns
          citizen complaints into routed, prioritized, tracked, escalated, and
          publicly auditable civic workflows.
        </p>

        <div className="hero-actions">
          <button className="btn" onClick={() => setActiveView("citizen")}>
            Start citizen complaint
          </button>

          <button className="btn secondary" onClick={() => setActiveView("admin")}>
            Open admin control center
          </button>

          <button className="btn secondary" onClick={() => setActiveView("governance")}>
            View governance report
          </button>
          <button className="btn secondary" onClick={runAutomationScan}>
  Run autonomous scan
</button>
        </div>
      </section>

      <nav className="nav-tabs" aria-label="CivicOps dashboards">
        <button
          className={`tab ${activeView === "overview" ? "active" : ""}`}
          onClick={() => setActiveView("overview")}
        >
          1. System Overview
        </button>

        <button
          className={`tab ${activeView === "citizen" ? "active" : ""}`}
          onClick={() => setActiveView("citizen")}
        >
          2. Citizen Dashboard
        </button>

        <button
          className={`tab ${activeView === "admin" ? "active" : ""}`}
          onClick={() => setActiveView("admin")}
        >
          3. Admin Control Center
        </button>

        <button
          className={`tab ${activeView === "officer" ? "active" : ""}`}
          onClick={() => setActiveView("officer")}
        >
          4. Field Officer Dashboard
        </button>

        <button
  className={`tab ${activeView === "supervisor" ? "active" : ""}`}
  onClick={() => setActiveView("supervisor")}
>
  5. Supervisor Escalation
</button>

        <button
          className={`tab ${activeView === "intelligence" ? "active" : ""}`}
          onClick={() => setActiveView("intelligence")}
        >
          6. City Intelligence
        </button>

        <button
          className={`tab ${activeView === "governance" ? "active" : ""}`}
          onClick={() => setActiveView("governance")}
        >
          7. Governance Report
        </button>

        <button className="tab" onClick={resetDemo}>
          Reset Demo
        </button>
      </nav>

      {activeView === "overview" && (
        <section className="grid two">
          <div className="card">
            <h2>What problem are we solving?</h2>

            <p>
              Most civic platforms stop at complaint registration. The real
              problem is what happens after a complaint is submitted: wrong
              department assignment, duplicate reports, no SLA visibility,
              delayed escalation, and weak public transparency.
            </p>

            <div className="flow-box">
              <div>Citizen Complaint</div>
              <span>→</span>
              <div>AI Understanding</div>
              <span>→</span>
              <div>Routing</div>
              <span>→</span>
              <div>SLA Tracking</div>
              <span>→</span>
              <div>Escalation</div>
              <span>→</span>
              <div>Governance Report</div>
            </div>
          </div>

          <div className="card">
            <OrchestratorPanel complaint={selectedComplaint} />
          </div>

          <div className="grid three overview-metrics">
            <div className="metric">
              <span>Total complaints</span>
              <strong>{report.totalComplaints}</strong>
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
        </section>
      )}

      {activeView === "citizen" && (
        <section className="grid two">
          <div className="card">
            <h2>Citizen Dashboard</h2>

            <p>
              This is where a citizen reports a civic issue using simple natural
              language. The citizen does not need to know the department, SLA, or
              complaint category.
            </p>

            <DemoScenarioButtons onSelect={setForm} />

            <div className="form-grid">
              <div className="field">
                <label htmlFor="citizenName">Citizen name</label>
                <input
                  id="citizenName"
                  className="input"
                  value={form.citizenName}
                  placeholder="Optional"
                  onChange={(event) =>
                    setForm({ ...form, citizenName: event.target.value })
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
                    setForm({ ...form, citizenContact: event.target.value })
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
                    setForm({ ...form, locationText: event.target.value })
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
                <label htmlFor="description">Complaint description</label>
                <textarea
                  id="description"
                  className="textarea"
                  value={form.description}
                  onChange={(event) =>
                    setForm({ ...form, description: event.target.value })
                  }
                />
              </div>

              <div className="field">
                <label htmlFor="imageHint">Image hint for demo</label>
                <input
                  id="imageHint"
                  className="input"
                  value={form.imageHint ?? ""}
                  placeholder="Example: photo shows garbage dump or open manhole"
                  onChange={(event) =>
                    setForm({ ...form, imageHint: event.target.value })
                  }
                />
              </div>

              <button className="btn" onClick={submitComplaint}>
                Submit and run agentic workflow
              </button>
            </div>
          </div>

          <div className="card">
            <OrchestratorPanel />
          </div>
        </section>
      )}

      {activeView === "admin" && (
        <section className="grid">
          <div className="dashboard-title">
            <div>
              <span className="system-label">Admin Control Center</span>
              <h2>Complaint registration, routing, SLA, and status control</h2>
            </div>

            <p>
              This dashboard is for municipal admins who monitor all complaints
              and coordinate department-level response.
            </p>
          </div>

          <div className="grid three">
            <div className="metric">
              <span>Total complaints</span>
              <strong>{report.totalComplaints}</strong>
            </div>

            <div className="metric">
              <span>Pending</span>
              <strong>{report.pendingComplaints}</strong>
            </div>

            <div className="metric">
              <span>SLA compliance</span>
              <strong>{report.slaComplianceRate}%</strong>
            </div>
          </div>

          <div className="grid two">
            <div className="card">
              <h2>Complaint queue</h2>

              <table className="complaint-table">
                <thead>
                  <tr>
                    <th>Issue</th>
                    <th>Ward</th>
                    <th>Priority</th>
                    <th>SLA</th>
                    <th>Status</th>
                  </tr>
                </thead>

                <tbody>
                  {complaints.map((complaint) => {
                    const sla = getSlaBadge(complaint);

                    return (
                      <tr
                        key={complaint.id}
                        className="complaint-row"
                        onClick={() => setSelectedId(complaint.id)}
                      >
                        <td>
                          <strong>{complaint.issueLabel}</strong>
                          <div className="small">{complaint.id}</div>
                        </td>

                        <td>{complaint.ward}</td>

                        <td>
                          <span className={`badge ${toneClass(complaint.priority)}`}>
                            {complaint.priority}
                          </span>
                        </td>

                        <td>
                          <span className={`badge ${sla.tone}`}>
                            {sla.label}
                          </span>
                        </td>

                        <td>{complaint.status}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {selectedComplaint && (
              <div className="card">
                <h2>Selected complaint control</h2>

                {lastCreatedId === selectedComplaint.id && (
                  <p>
                    <span className="badge success">
                      New agent workflow completed
                    </span>
                  </p>
                )}

                <h3>{selectedComplaint.issueLabel}</h3>
                <p>{selectedComplaint.description}</p>

                <div className="badge-row">
                  <span className={`badge ${toneClass(selectedComplaint.priority)}`}>
                    {selectedComplaint.priority}
                  </span>

                  <span className="badge neutral">
                    {selectedComplaint.departmentName}
                  </span>

                  <span className="badge neutral">{selectedComplaint.ward}</span>

                  <span className="badge neutral">
                    Similar reports: {selectedComplaint.duplicateCount}
                  </span>
                </div>

                <div className="status-flow">
                  {STATUS_FLOW.map((status) => (
                    <span
                      key={status}
                      className={`status-pill ${
                        selectedComplaint.status === status ? "active" : ""
                      }`}
                    >
                      {status}
                    </span>
                  ))}
                </div>

                <p className="small">
                  SLA deadline: {formatDate(selectedComplaint.slaDeadline)} ·
                  Escalation level: {selectedComplaint.escalationLevel}
                  {selectedComplaint.escalatedTo
                    ? ` · Escalated to: ${selectedComplaint.escalatedTo}`
                    : ""}
                </p>

                <div className="hero-actions">
                  <button
                    className="btn"
                    onClick={() => progressComplaint(selectedComplaint.id)}
                  >
                    Move to next status
                  </button>

                  <button
                    className="btn secondary"
                    onClick={() => escalateComplaint(selectedComplaint.id)}
                  >
                    Escalate
                  </button>
                </div>
              </div>
            )}
          </div>
        </section>
      )}

      {activeView === "officer" && selectedComplaint && (
        <section className="grid two">
          <div className="card">
            <h2>Field Officer Dashboard</h2>

            <p>
              This dashboard converts the selected complaint into a clear field
              work order for the department team.
            </p>

            <WorkOrderCard
  complaint={selectedComplaint}
  onProgress={() => progressComplaint(selectedComplaint.id)}
  onEscalate={() => escalateComplaint(selectedComplaint.id)}
/>

              
          </div>

          <div className="card">
            <h2>Agent decision trace</h2>

            <div className="trace-list">
              {selectedComplaint.agentTrace.map((step, index) => (
                <div className="trace-step" key={`${step.agent}-${index}`}>
                  <div className="trace-dot">{index + 1}</div>

                  <div>
                    <strong>{step.agent}</strong>
                    <div className="small">{step.decision}</div>
                    <div className="small">{step.detail}</div>
                    <div className="small">
                      Confidence: {Math.round(step.confidence * 100)}%
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {activeView === "supervisor" && (
  <SupervisorDashboard
    complaints={complaints}
    report={report}
    selectedComplaint={selectedComplaint}
    onSelectComplaint={setSelectedId}
    onEscalate={escalateComplaint}
    onProgress={progressComplaint}
  />
)}


      {activeView === "intelligence" && (
        <section className="grid two">
          <div className="card">
            <h2>City Intelligence Dashboard</h2>

            <p>
              This dashboard is for city-level intelligence: hotspot detection,
              duplicate clusters, SLA risk, and ward-wise civic load.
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
                    onClick={() => setSelectedId(complaint.id)}
                  >
                    {complaint.duplicateCount + 1}
                  </button>
                );
              })}
              {predictedRisks.map((risk) => {
  const size = 42 + Math.min(46, risk.riskScore / 2);
  const position = getCoordinatePosition(risk.latitude, risk.longitude);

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

            <div className="trace-list">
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
                    onClick={() => setSelectedId(complaint.id)}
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
      )}

      {activeView === "governance" && (
        <section className="grid two">
          <div className="card">
            <h2>Governance Report Dashboard</h2>

            <p>
              This dashboard converts live civic operations data into public
              accountability reports and department performance summaries.
            </p>

            <div className="grid three">
              <div className="metric">
                <span>Resolved</span>
                <strong>{report.resolvedComplaints}</strong>
              </div>

              <div className="metric">
                <span>Critical</span>
                <strong>{report.criticalComplaints}</strong>
              </div>

              <div className="metric">
                <span>SLA score</span>
                <strong>{report.slaComplianceRate}%</strong>
              </div>
            </div>

            <h2 className="section-spacer">Department performance</h2>

            <div className="trace-list">
              {report.departmentReports.map((department) => (
                <div className="trace-step" key={department.department}>
                  <div className="trace-dot">{department.efficiencyScore}</div>
                  <div>
                    <strong>{department.department}</strong>
                    <div className="small">
                      {department.total} total · {department.pending} pending ·{" "}
                      {department.slaBreached} SLA breached ·{" "}
                      {department.efficiencyScore}/100 efficiency
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <div className="hero-actions">
              <button
                className="btn"
                onClick={() => navigator.clipboard.writeText(reportText)}
              >
                Copy report
              </button>
            </div>
          </div>

          <div className="card">
            <h2>Generated transparency report</h2>
            <div className="report-box">{reportText}</div>
          </div>
        </section>
      )}

      <p className="footer-note">
        Built for PS-10 as a multi-agent civic operations MVP. Current version
        uses deterministic agents for reliable hackathon demonstration.
      </p>
    </main>
  );
}