# CivicOps AI Architecture

CivicOps AI is an autonomous civic grievance and urban operations MVP for PS-10:
Smart City Grievance and Civic Issue Resolution System. The application is
built as a Next.js control center that can run fully in local demo mode, then
upgrade to Supabase and LLM-backed agents through environment variables.

## System Goal

Most grievance portals stop after complaint registration. CivicOps AI models the
full civic operations loop:

1. Citizen reports a civic issue.
2. Agents understand, classify, and route the complaint.
3. The system assigns priority, SLA, and department ownership.
4. Dashboards track work, SLA risk, escalation, and field closure.
5. Citizens verify or reopen resolution.
6. Governance reports summarize transparency and department performance.

## Runtime Modes

The app supports two data modes:

- Local demo mode: complaints are seeded and persisted in browser
  `localStorage`. This mode needs no external services and is best for live
  hackathon demos.
- Supabase mode: complaints, updates, traces, departments, wards, escalations,
  clusters, predicted risks, and governance reports can be stored in Supabase
  PostgreSQL using the schema in `supabase/schema.sql`.

The agent layer also supports two reasoning modes:

- Deterministic fallback agents: rule-based classifiers, routing, severity,
  SLA, duplicate detection, and report metrics.
- Optional LLM enhancement: OpenAI, Groq, or Anthropic can improve complaint
  understanding, work-order generation, and governance report narration.

## High-Level Flow

```text
Citizen Intake
  -> API Orchestrator
  -> Complaint Understanding Agent
  -> Location Intelligence Agent
  -> Department Routing Agent
  -> Duplicate Detection Agent
  -> Priority and Severity Agent
  -> SLA Management Agent
  -> Image Evidence Agent
  -> Work Order Generation Agent
  -> Storage Layer
  -> Dashboards and Notifications
```

## Frontend Surfaces

The primary application shell is `components/CivicOpsApp.tsx`. It coordinates
the role-based views through `hooks/useCivicOpsState.ts`.

- Overview: executive summary of open issues, SLA risks, and selected incident.
- Citizen: complaint intake, GPS/manual location capture, tracking, and
  verification.
- Admin: operational command center for routing, status movement, escalation,
  and agent trace review.
- Officer: assigned work orders, field checklist, closure proof, and progress
  updates.
- Supervisor: escalated issues, SLA risks, backlog, and intervention queue.
- Intelligence: heatmap, predicted risks, hotspots, and SLA breach forecasting.
- Governance: public-safe transparency report and department/ward metrics.
- Public Transparency: read-only `/transparency` page with aggregate metrics,
  ward hotspots, department efficiency, recent escalations, and PII-free report
  text.

## Agent Responsibilities

### Complaint Understanding Agent

Classifies free-text citizen complaints into civic issue types such as solid
waste, water leakage, streetlight fault, road pothole, open manhole, drainage
overflow, traffic signal fault, illegal dumping, or other civic issue.

When LLM keys are configured, the system asks the LLM for structured issue
analysis. If the LLM is unavailable or returns invalid output, deterministic
keyword classification remains active.

### Location Intelligence Agent

Extracts location text from the complaint and maps known Chennai places such as
T. Nagar, Mylapore, Adyar, Velachery, Anna Nagar, Royapuram, Alandur, and
Sholinganallur to ward and municipality records. If browser GPS coordinates are
supplied inside the Chennai reference area, the system maps them to the nearest
configured Chennai ward/zone. Coordinates outside the Chennai reference area are
kept as jurisdiction pending until a municipal GIS integration is added.

### Department Routing Agent

Maps issue types to departments:

- Solid waste and illegal dumping: Municipal Sanitation Unit
- Water leakage: Water Supply Board
- Streetlight and traffic signal faults: Electrical Maintenance Department
- Road potholes and open manholes: Public Works Department
- Drainage overflow: Drainage and Stormwater Department
- Other issues: Municipal Civic Response Cell

### Priority and Severity Agent

Calculates a severity score from base issue risk, urgency keywords, duplicate
signals, public health risk, safety risk, traffic impact, and observed delay.
Scores map to Low, Medium, High, or Critical priority.

### Duplicate Detection Agent

Finds active complaints with the same issue type and ward. Matching complaints
are grouped into a civic incident cluster so city staff can manage one incident
instead of many separate tickets.

### SLA Management Agent

Assigns issue-specific SLA hours. Critical and high-priority issues receive
shorter timelines. The dashboards use SLA state to display safe, at-risk,
breached, or completed complaints.

### Escalation Agent

Escalates complaints when an SLA is breached, when an issue is close to breach,
or when a critical complaint requires supervisor attention. Escalations update
the complaint trace, status history, and dashboard queues.

### Image Evidence Agent

Records citizen photo evidence and uses a heuristic fallback to infer image
signals from the complaint context. This is intentionally structured so a real
vision provider can be added without changing the rest of the workflow.

### Work Order Generation Agent

When an LLM provider is configured, this agent creates a field-ready work order:
task title, required action, safety protocol, checklist, closure proof, and
verification rule. Without LLM keys, the app continues with deterministic
operational data.

### Resolution Verification Agent

Supports citizen verification after an officer marks work complete. Citizens can
confirm closure or reject resolution, which reopens the complaint and keeps the
operations loop honest.

### Transparency Reporting Agent

Builds governance metrics such as total complaints, resolved complaints,
pending complaints, SLA compliance, average resolution time, top issues, ward
reports, department reports, and recommendations. Optional LLM narration turns
these metrics into a public-safe report brief.

## Backend API Routes

- `POST /api/agent/process-complaint`: runs the complaint orchestrator and
  persists the result when Supabase is configured.
- `GET /api/complaints`: fetches complaints from Supabase or signals local demo
  mode.
- `PATCH /api/complaints/[id]/status`: advances workflow status.
- `PATCH /api/complaints/[id]/escalate`: escalates an unresolved complaint.
- `PATCH /api/complaints/[id]/verify`: verifies or rejects resolution.
- `PATCH /api/complaints/[id]/closure`: stores officer closure proof.
- `POST /api/reports/generate`: creates the governance report text.
- `GET /api/system/health`: reports Supabase and LLM configuration status.

## Data Model

The central entity is `Complaint` from `types/index.ts`. It contains citizen
input, classification, location, department, priority, SLA, duplicate cluster,
status history, agent trace, image evidence, work order, closure proof, and
verification state.

Supabase expands this into normalized tables:

- `complaints`
- `complaint_updates`
- `agent_traces`
- `departments`
- `wards`
- `escalations`
- `complaint_clusters`
- `predicted_risks`
- `governance_reports`

## Resilience Strategy

Every external dependency is optional for the demo:

- No Supabase keys: the app runs with seed data and local browser persistence.
- No LLM keys: deterministic agents classify, route, score, and report.
- No notification provider: notifications are logged through the console stub.
- No vision provider: photo evidence is recorded with heuristic context.

This makes the project reliable in a live judging environment while still
showing a path to production integrations.

## Production Upgrade Path

Recommended next steps:

1. Add authentication and role-based access control with Supabase Auth.
2. Enable Supabase Row Level Security policies for citizen, officer,
   supervisor, admin, and public transparency views.
3. Connect a real GIS or ward-boundary service for GPS-to-jurisdiction mapping.
4. Add email/SMS notifications using Resend, Twilio, or a government gateway.
5. Add real vision analysis for potholes, garbage, waterlogging, and open
   manhole evidence.
6. Add automated tests for classification, routing, SLA, escalation, duplicate
   clustering, and reporting.
7. Export governance reports as PDF or public share links.

## What Makes It Agentic

The system does not only create a ticket. It makes operational decisions and
keeps evidence for those decisions through agent traces. Each complaint carries
the reasoning path from intake to routing, severity, SLA, escalation, work
order, and verification. That trace is the core difference between a basic
grievance form and an autonomous civic operations layer.
