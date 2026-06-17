# CivicOps AI - Detailed PPT Content Brief

Use this document as source content for creating a presentation. It is written to be pasted into another LLM and converted into a slide deck.

## 1. Project Title

CivicOps AI: Autonomous Civic Grievance and Urban Operations Platform

## 2. One-Line Pitch

CivicOps AI converts citizen complaints into an autonomous civic operations workflow that understands, routes, prioritizes, escalates, verifies, and reports civic issues end to end.

## 3. Problem Understanding

Most civic grievance platforms work like passive ticketing systems. Citizens submit complaints, but the system often stops at registration. This creates several operational gaps:

- Complaints are not consistently classified into the correct civic category.
- Location details are often vague, incomplete, or not mapped to a municipal ward.
- Department routing depends on manual review, creating avoidable delay.
- High-risk complaints such as open manholes, drainage overflow, water leakage, traffic signal failure, and waste accumulation may not receive urgent attention quickly enough.
- Duplicate complaints from the same area are treated as separate tickets instead of being merged into a civic incident cluster.
- SLA risk and escalation are often reactive rather than proactively monitored.
- Field officers may receive a ticket without enough operational guidance, safety context, or closure requirements.
- Citizens may not get a proper way to verify whether the problem was actually resolved.
- Governance teams lack clean, public-safe metrics for ward performance, department efficiency, SLA compliance, and recurring hotspots.

CivicOps AI addresses this by acting as an intelligent civic operations layer above normal complaint registration. The system does not only capture the complaint; it interprets the problem, maps location, decides department ownership, assigns priority, tracks SLA risk, escalates delays, supports field closure, asks the citizen to verify resolution, and generates transparency reports.

## 4. Target Problem Statement

The project is designed for the smart city grievance and civic issue resolution problem space. The target users are:

- Citizens who need a simple way to report civic problems in natural language.
- Municipal admins who need a command center for routing, escalation, and SLA visibility.
- Field officers who need clear work orders, safety instructions, and closure proof requirements.
- Supervisors who need to see escalations, SLA breaches, and critical pending issues.
- Governance teams who need transparency reports without exposing citizen private data.
- Public viewers who need aggregate accountability metrics instead of raw complaint details.

## 5. Core Solution

CivicOps AI is a Next.js-based civic operations MVP with a multi-agent architecture. It can run fully in local demo mode using deterministic agents and browser persistence, while also supporting Supabase persistence and optional LLM-backed reasoning through OpenAI, Groq, or Anthropic.

The platform provides:

- Citizen complaint intake with natural language description.
- Manual location text and device GPS support.
- Complaint classification and civic issue understanding.
- Chennai ward and zone mapping for known demo locations.
- Department routing based on issue type.
- Severity scoring and priority assignment.
- SLA deadline calculation.
- Duplicate detection and cluster creation.
- Escalation monitoring and manual or automatic escalation.
- Field officer work order support.
- Image evidence recording.
- Officer closure proof.
- Citizen verification or rejection of closure.
- Intelligence dashboard with predicted operational risks.
- Governance report generation.
- Public-safe transparency page.
- Local fallback mode for reliable hackathon demos.
- Supabase-ready backend schema for production upgrade.

## 6. Agent Architecture Design

CivicOps AI uses a modular agent architecture. Each agent handles one civic operations responsibility and appends its reasoning to an explainable agent trace. This makes the system auditable and easier to extend.

### 6.1 Master Orchestrator

The Master Orchestrator coordinates the full complaint lifecycle. It receives citizen input, passes it through classification, location, routing, duplicate detection, SLA, evidence, work order, storage, and notification steps, then returns a structured complaint object.

Responsibilities:

- Start the complaint processing workflow.
- Combine deterministic and optional LLM outputs.
- Ensure all agent decisions are captured in the agent trace.
- Produce a final complaint record with department, priority, SLA, cluster, location, and status.
- Add a final trace entry confirming the end-to-end workflow.

### 6.2 LLM Complaint Understanding Agent

This agent optionally uses an LLM to interpret the citizen complaint. It returns structured JSON containing issue type, issue label, summary, urgency signals, risk factors, reasoning, and confidence.

If no LLM key is configured, or if the LLM output fails validation, the deterministic classifier remains active.

Supported LLM providers:

- OpenAI
- Groq through an OpenAI-compatible endpoint
- Anthropic

### 6.3 Deterministic Complaint Understanding Agent

This fallback agent classifies complaints using civic keyword patterns. It covers civic issue categories such as:

- Solid waste management
- Water leakage
- Streetlight fault
- Road pothole
- Open manhole
- Drainage overflow
- Traffic signal fault
- Illegal dumping
- Other civic issue

This agent ensures demo reliability even when no external AI service is available.

### 6.4 Location Intelligence Agent

The Location Intelligence Agent maps citizen location input to municipal context.

Capabilities:

- Extracts location from complaint text or location field.
- Supports manual location text.
- Supports device GPS coordinates.
- Maps known Chennai locations such as T. Nagar, Mylapore, Adyar, Velachery, Anna Nagar, Royapuram, Alandur, and Sholinganallur.
- Maps recognized places to ward, zone, municipality, latitude, longitude, and municipal inbox.
- Marks GPS points outside the Chennai reference area as jurisdiction pending.

Production upgrade path:

- Replace demo reference points with official municipal GIS polygons.
- Add ward boundary lookup service.
- Add reverse geocoding and address normalization.

### 6.5 Department Routing Agent

This agent maps the classified issue type to the correct department:

- Solid waste and illegal dumping -> Municipal Sanitation Unit
- Water leakage -> Water Supply Board
- Streetlight and traffic signal faults -> Electrical Maintenance Department
- Road pothole and open manhole -> Public Works Department
- Drainage overflow -> Drainage and Stormwater Department
- Other civic issues -> Municipal Civic Response Cell

The routing output is also used to generate assignment notifications and supervisor escalation targets.

### 6.6 Priority and Severity Agent

This agent calculates a severity score from 0 to 100. It considers:

- Base risk of the issue type.
- Safety signals such as accident, danger, unsafe, school, children, hospital.
- Public health signals such as bad smell, disease, mosquito, blocked drainage.
- Traffic impact signals such as main road, vehicles, traffic.
- Delay signals such as many days, 4 days, 5 days, week.
- Duplicate complaint count in the same ward and issue category.

Priority mapping:

- 85 and above -> Critical
- 70 to 84 -> High
- 45 to 69 -> Medium
- Below 45 -> Low

### 6.7 Duplicate Detection Agent

This agent detects active complaints with the same issue type and ward. If similar active complaints exist, the new complaint joins the same civic incident cluster.

Benefits:

- Reduces duplicate operational work.
- Converts repeated citizen complaints into hotspot intelligence.
- Helps admins treat many related complaints as one larger civic issue.
- Improves planning for recurring ward-level problems.

### 6.8 SLA Management Agent

This agent assigns issue-specific SLA hours and creates a deadline.

Example base SLA values:

- Open manhole -> 6 hours
- Water leakage -> 24 hours
- Drainage overflow -> 24 hours
- Traffic signal fault -> 24 hours
- Solid waste management -> 48 hours
- Streetlight fault -> 72 hours
- Illegal dumping -> 72 hours
- Road pothole -> 120 hours
- Other civic issue -> 72 hours

The SLA Management Agent also supports SLA states:

- Safe
- At risk
- Breached
- Completed

### 6.9 Escalation Agent

The Escalation Agent triggers escalation when complaints breach SLA, approach SLA risk, or require urgent supervisor attention.

Escalation levels:

- Level 1 -> Department supervisor
- Level 2 -> Department escalation officer
- Level 3 and above -> Municipal Commissioner Cell

The escalation event updates:

- Escalation level
- Escalated-to officer or desk
- Status history
- Agent trace
- Notification audit

### 6.10 Image Evidence Agent

The Image Evidence Agent records citizen-provided photo evidence or image hints. In the current MVP, it uses heuristic fallback logic based on complaint context and image hints.

Supported evidence signals:

- Road surface damage
- Visible waste accumulation
- Water leakage
- Streetlight infrastructure
- Open manhole hazard
- Drainage overflow

Production upgrade path:

- Connect a real vision model.
- Detect potholes, garbage, waterlogging, streetlight faults, and manhole hazards from uploaded images.
- Store image confidence and detected evidence in the complaint record.

### 6.11 Work Order Generation Agent

When an LLM provider is configured, this agent creates structured field work order guidance:

- Task title
- Required action
- Safety protocol
- Field checklist
- Closure proof requirements
- Verification rule

This helps field officers move from a generic complaint to a practical action plan.

If LLM generation fails, the system still remains functional through deterministic complaint data and templates.

### 6.12 Resolution Verification Agent

This agent supports the post-resolution accountability loop.

Workflow:

- Field officer submits closure proof.
- Complaint status becomes Resolved.
- Citizen receives verification request.
- Citizen can confirm resolution.
- Citizen can reject closure if the issue persists.
- Rejected closure reopens the complaint and triggers escalation.

This prevents false closure and keeps citizen feedback inside the operational workflow.

### 6.13 Predictive Risk Agent

The system builds predicted risk cards from active complaints.

Risk types include:

- Repeat hotspot risk
- SLA breach propagation risk
- Rainfall-linked drainage risk
- Night-time public safety risk
- Utility disruption risk

Each prediction includes:

- Risk type
- Ward
- Municipality
- Location coordinates
- Risk score
- Source complaint or cluster
- Reason
- Recommended action
- Forecast window

### 6.14 Governance Reporting Agent

The Governance Reporting Agent builds public-safe reports from complaint data.

Metrics include:

- Total complaints
- Resolved complaints
- Pending complaints
- Critical complaints
- Escalated complaints
- SLA breached complaints
- SLA compliance rate
- Average resolution hours
- Top issue categories
- Ward-level reports
- Department-level reports
- Recommendations

With LLM enabled, the system can convert metrics into a polished governance brief while excluding citizen names, phone numbers, and private descriptions.

### 6.15 Notification Audit Agent

The platform records notification audit events for operational transparency.

Events include:

- Citizen acknowledgement
- Department assignment
- Escalation alert
- Closure verification request
- Citizen resolution confirmed
- Citizen reopen alert

Each audit record stores recipient role, recipient, channel, status, provider, message, and timestamp.

## 7. Workflow and Agent Orchestration

### 7.1 End-to-End Complaint Workflow

1. Citizen submits a complaint using natural language, location, optional GPS, and optional image evidence.
2. The frontend sends the complaint to `POST /api/agent/process-complaint`.
3. The backend validates the complaint input.
4. Existing complaints are loaded from Supabase if configured, otherwise from browser/local demo state.
5. The LLM classifier attempts structured complaint analysis if an LLM provider is available.
6. The deterministic classifier provides fallback classification.
7. The Location Intelligence Agent maps the issue to a ward and municipality.
8. The Department Routing Agent assigns the responsible department.
9. The Duplicate Detection Agent checks similar active complaints in the same ward.
10. The Priority and Severity Agent calculates severity score and priority.
11. The SLA Management Agent assigns SLA hours and deadline.
12. The Image Evidence Agent records image signals if an image URL or hint is provided.
13. The Work Order Generation Agent optionally creates field guidance with an LLM.
14. The Notification Audit Agent records citizen acknowledgement and department assignment events.
15. The complaint is saved to Supabase if configured.
16. The complaint is also cached locally for demo resilience.
17. Dashboards update with selected complaint, SLA risk, critical queue, predicted risks, and reports.

### 7.2 Status Lifecycle

The complaint status flow is:

Reported -> Assigned -> In Progress -> Inspection Scheduled -> Resolved -> Citizen Verified -> Closed

Important behavior:

- New complaints are automatically moved from Reported to Assigned after routing.
- Admins and officers can progress complaint status.
- Officers can submit closure proof, which marks the issue as Resolved.
- Citizens can verify resolution, which marks the issue as Citizen Verified.
- Citizens can reject resolution, which reopens the complaint as In Progress and escalates it.

### 7.3 Escalation Workflow

Escalation can happen manually or through automation scan.

Escalation triggers:

- SLA state is breached.
- SLA state is at risk with low hours remaining.
- Critical complaint is close to breach.
- Citizen rejects officer closure.

Escalation outputs:

- Escalation level increases.
- Supervisor or escalation officer is assigned.
- Status history records the event.
- Agent trace records reasoning.
- Notification audit records an escalation alert.

### 7.4 Field Officer Workflow

The field officer dashboard shows assigned work and operational context.

Officer actions:

- View work order guidance.
- Review issue type, location, ward, priority, SLA, and risk signals.
- Move status forward.
- Escalate if needed.
- Submit closure note.
- Submit closure image URL as proof.

The officer workflow is designed to move the system from complaint registration to real-world action.

### 7.5 Citizen Verification Workflow

After officer closure:

1. The complaint is marked Resolved.
2. Citizen receives a closure verification request.
3. Citizen reviews the status in the citizen portal.
4. Citizen can confirm resolution.
5. Citizen can reject resolution.
6. Rejection reopens the complaint and triggers escalation.

This creates a closed feedback loop where the citizen has the final verification signal.

### 7.6 Governance and Transparency Workflow

1. The system aggregates current complaint data.
2. It computes ward, department, issue, SLA, and resolution metrics.
3. It generates deterministic recommendations.
4. If configured, an LLM creates a public-safe governance narrative.
5. The governance dashboard displays metrics and report text.
6. The public transparency page exposes aggregate data without private citizen details.

## 8. Technology Stack

### 8.1 Frontend

- Next.js 14
- React 18
- TypeScript
- CSS through `app/globals.css`
- Lucide and lucide-react for icons
- React Leaflet and Leaflet for map-based visualization support

### 8.2 Backend

- Next.js App Router API routes
- TypeScript service layer
- Supabase server client for database persistence
- Local fallback mode using browser `localStorage`
- API routes for complaint processing, status updates, escalation, verification, closure, reporting, and health checks

### 8.3 Database

Supabase PostgreSQL schema is prepared for production-style persistence.

Tables include:

- profiles
- departments
- wards
- complaints
- complaint_updates
- agent_traces
- escalations
- complaint_clusters
- predicted_risks
- governance_reports

Indexes are added for common operational queries:

- complaint public ID
- status
- priority
- ward
- department
- cluster ID
- created timestamp
- complaint update lookup
- agent trace lookup

### 8.4 AI and LLM Integration

The LLM layer supports:

- OpenAI
- Groq
- Anthropic

LLM usage areas:

- Complaint understanding
- Risk explanation
- Work order generation
- Governance report narration

Validation and fallback:

- Zod schemas validate structured LLM output.
- Invalid or failed LLM responses fall back to deterministic agents.
- The system remains usable without any LLM key.

### 8.5 Testing and Validation

The project includes a Node test command using `tsx`:

```text
npm test
```

The test setup is intended for agent logic such as classification, routing, SLA, escalation, duplicate clustering, and reporting.

### 8.6 Runtime Modes

Local demo mode:

- No external services required.
- Uses seed complaints.
- Persists state in browser `localStorage`.
- Reliable for hackathon judging and offline demos.

Supabase mode:

- Uses Supabase PostgreSQL.
- Stores complaints, updates, traces, departments, wards, escalations, clusters, risks, and reports.
- Enabled by environment variables.

LLM-enhanced mode:

- Uses configured LLM provider.
- Adds richer reasoning, work orders, and governance reports.
- Deterministic fallback remains active.

## 9. Data Flow and Integrations

### 9.1 Complaint Data Flow

Citizen input includes:

- Citizen name
- Citizen contact
- Description
- Location text
- Image hint
- Image URL
- Latitude
- Longitude
- Location accuracy
- Location source

The system converts this into a structured complaint containing:

- Public complaint ID
- Title
- Issue type and label
- Urgency signals
- Location, ward, municipality, latitude, longitude
- Department ID and department name
- Severity score
- Priority
- Status
- SLA hours and deadline
- Duplicate count
- Cluster ID
- Escalation level and escalation target
- Status history
- Agent trace
- Notification audit
- Image analysis
- Work order guidance
- Closure proof
- Verification status

### 9.2 Frontend to Backend Flow

Frontend hook:

- `hooks/useCivicOpsState.ts`

Main process route:

- `POST /api/agent/process-complaint`

Supporting API routes:

- `GET /api/complaints`
- `PATCH /api/complaints/[id]/status`
- `PATCH /api/complaints/[id]/escalate`
- `PATCH /api/complaints/[id]/verify`
- `PATCH /api/complaints/[id]/closure`
- `POST /api/reports/generate`
- `GET /api/system/health`

### 9.3 Storage Flow

If Supabase is configured:

- Complaints are read from Supabase.
- New complaints are saved to Supabase.
- Complaint updates and agent traces are saved as child records.
- Updates to status, closure, escalation, and verification persist back to Supabase.

If Supabase is not configured:

- Seed complaints are loaded.
- Complaint state is stored in browser `localStorage`.
- The app remains fully demoable.

### 9.4 Notification Integration

Current build uses local/demo notification delivery and audit logging.

Notification targets:

- Citizen acknowledgement
- Department assignment
- Escalation alert
- Closure verification request
- Citizen confirmation
- Citizen reopen alert

Future production integrations:

- SMS gateway
- WhatsApp gateway
- Email provider
- Government notification system
- Municipal dispatch inboxes

### 9.5 Municipal Routing Integration

The system includes Chennai-oriented demo routing metadata:

- Greater Chennai public contact
- Ward and zone mapping
- Municipal inbox mapping
- WhatsApp follow-up link generator

Future production integration:

- Official municipal ward boundary service
- Live dispatch systems
- Department workforce management tools
- GIS and map layers

### 9.6 Public Transparency Integration

The `/transparency` page shows a public-safe version of operational metrics.

It intentionally excludes:

- Citizen names
- Citizen phone numbers
- Raw complaint descriptions
- Private evidence details

It includes:

- Aggregate complaint count
- Resolved and pending count
- SLA compliance
- Critical issues
- Escalations
- Ward hotspots
- Top civic issue categories
- Department performance
- Public governance brief

## 10. User-Facing Modules Developed

### 10.1 Citizen Portal

Features:

- Complaint intake
- Natural language description
- Location text
- Device location support
- Image hint or image URL
- Complaint tracking
- Citizen verification
- Rejection and reopening of unresolved complaints

### 10.2 Admin Control Center

Features:

- Complaint table
- Selected complaint details
- Agent trace review
- Status progression
- Escalation action
- Governance summary metrics
- SLA risk visibility

### 10.3 Field Officer Dashboard

Features:

- Assigned complaint view
- Work order card
- Priority and SLA context
- Field checklist and closure proof support
- Progress complaint action
- Escalate complaint action
- Closure note and image URL submission

### 10.4 Supervisor Dashboard

Features:

- Escalated complaint queue
- SLA risk queue
- Critical open complaints
- Backlog monitoring
- Supervisor intervention actions

### 10.5 City Intelligence Dashboard

Features:

- City map and hotspot visualization
- Predicted operational risks
- Critical open queue
- SLA breach risk queue
- Ward-level intelligence
- Preventive action recommendations

### 10.6 Governance Report Dashboard

Features:

- Total complaints
- Resolved and pending count
- SLA compliance rate
- Average resolution time
- Department efficiency
- Ward reports
- Top issue categories
- Generated governance report text

### 10.7 Public Transparency Page

Features:

- Read-only public report
- Public-safe aggregate metrics
- Ward hotspots
- Issue mix
- Recent escalations
- Department accountability
- No citizen PII exposed

### 10.8 System Overview Dashboard

Features:

- Executive summary metrics
- Open complaint count
- SLA risk count
- Critical open count
- Selected incident summary
- Quick navigation into operational dashboards

## 11. Additional Features Developed

The project includes several features beyond basic complaint registration:

- Role-based dashboard experience for citizens, admins, officers, supervisors, intelligence users, and governance users.
- Standalone page routes for citizen, admin, officer, supervisor, intelligence, governance, and public transparency views.
- App frame with sidebar navigation and system mode badge.
- System health endpoint showing Supabase and LLM configuration status.
- Local and Supabase dual-mode data handling.
- Merge logic between cached local complaints and Supabase complaints.
- Remembered selected complaint and last-created complaint in local storage.
- Reset demo action for clean presentations.
- Automation scan action that runs auto-escalation and opens intelligence view.
- Notification audit tracking for operational accountability.
- Municipal routing helper with Chennai contact metadata.
- WhatsApp complaint follow-up URL generation.
- GPS-based nearest Chennai ward mapping.
- Jurisdiction pending handling for out-of-area device GPS.
- Public-safe governance reporting without citizen PII.
- LLM provider abstraction with OpenAI, Groq, and Anthropic support.
- Zod validation for LLM JSON outputs.
- Heuristic image evidence support.
- Officer closure proof and citizen verification loop.
- Citizen rejection flow that reopens and escalates complaints.
- Predicted risks for hotspots, SLA breach risk, rainfall drainage risk, night safety risk, and utility disruption risk.
- Supabase migrations for location source, location accuracy, operational evidence columns, and notification audit.
- Backend smoke test page for API validation.
- Seed data for realistic demo scenarios including garbage accumulation, open manhole, water leakage, streetlight fault, and other civic issues.

## 12. Expected Outcomes

### 12.1 Citizen Outcomes

- Easier complaint submission using natural language.
- Faster acknowledgement and tracking.
- More transparent status lifecycle.
- Ability to verify or reject closure.
- Greater confidence that complaints are not silently closed.

### 12.2 Municipal Admin Outcomes

- Faster triage and routing.
- Reduced manual classification workload.
- Better visibility into SLA risks.
- Clear explanation of every agent decision.
- Unified view of complaints, priorities, departments, and escalations.

### 12.3 Field Officer Outcomes

- Clear task context and priority.
- Department-specific work order guidance.
- Safety protocol and checklist.
- Closure proof requirements.
- Reduced ambiguity in field execution.

### 12.4 Supervisor Outcomes

- Early visibility into breached or at-risk complaints.
- Escalation queues organized by priority and department.
- Better intervention planning.
- Reduced risk of critical incidents being missed.

### 12.5 Governance Outcomes

- Public-safe reporting.
- Ward and department performance tracking.
- SLA compliance measurement.
- Hotspot identification.
- Data-backed recommendations.

### 12.6 City-Level Outcomes

- Faster response to high-risk civic hazards.
- Better resource allocation across wards.
- Reduced duplicate complaint handling.
- Increased accountability and public trust.
- Better preparedness through predictive risk signals.

## 13. Scalability Considerations

### 13.1 Technical Scalability

The architecture separates frontend, API routes, agent logic, service integrations, and database storage. This makes it easier to scale each part independently.

Scalability paths:

- Move heavy agent workflows to background jobs.
- Use queues for notification dispatch and escalation scanning.
- Store complaint data in Supabase/PostgreSQL with indexed queries.
- Add pagination and filtering for large complaint volumes.
- Cache public transparency metrics for high-traffic access.
- Convert predicted risk generation into scheduled jobs.
- Add vector search or geospatial indexing for duplicate detection.

### 13.2 Data Scalability

Current schema supports normalization across complaints, updates, traces, departments, wards, clusters, escalations, predicted risks, and reports.

Future data improvements:

- PostGIS for ward polygon and distance queries.
- Full-text search for complaint descriptions.
- Audit log table for every actor action.
- Separate evidence table for multiple images or files.
- Materialized views for governance dashboards.
- Partitioning complaints by month or municipality for very large deployments.

### 13.3 AI Scalability

The LLM layer is optional and isolated. The deterministic agents remain the base operational layer.

AI scaling options:

- Use deterministic agents for first-pass routing.
- Use LLMs only for ambiguous complaints or governance summaries.
- Batch low-priority LLM enrichment.
- Add caching for repeated prompt outputs.
- Use smaller models for classification and larger models for reports.
- Add confidence thresholds and human review for uncertain decisions.

### 13.4 Operational Scalability

The design can support multiple departments, wards, and escalation hierarchies.

Future operational upgrades:

- Role-based access control with Supabase Auth.
- Department-specific dashboards.
- Officer assignment and shift management.
- Escalation policies configurable by municipality.
- Integration with field workforce apps.
- Integration with public helpline and WhatsApp channels.

### 13.5 Governance and Privacy Scalability

The public transparency page is designed to publish aggregate metrics without exposing sensitive citizen data.

Future governance upgrades:

- Row Level Security policies in Supabase.
- Separate public views and private internal views.
- Automated redaction for public report text.
- Monthly PDF report generation.
- Open data API for aggregate civic performance.
- Compliance audit trail for complaint handling.

## 14. Why This Is Agentic

CivicOps AI is agentic because it makes operational decisions rather than simply storing form submissions.

Agentic characteristics:

- It understands complaint text.
- It extracts risk and urgency signals.
- It maps location to municipal context.
- It routes work to the right department.
- It computes severity and priority.
- It assigns SLA deadlines.
- It detects duplicate civic incidents.
- It monitors SLA risk.
- It escalates unresolved or high-risk issues.
- It generates work orders.
- It records evidence and closure proof.
- It asks citizens to verify resolution.
- It creates governance reports and recommendations.
- It keeps an explainable trace of every agent decision.

The agent trace is a key differentiator. Every complaint carries reasoning from intake to routing, severity, SLA, escalation, work order, and verification.

## 15. Recommended PPT Structure

### Slide 1: Title

Title: CivicOps AI

Subtitle: Autonomous Civic Grievance and Urban Operations Platform

Visual idea: City operations dashboard with complaints, map pins, SLA alerts, and agent trace.

### Slide 2: Problem

Explain that most grievance systems stop at complaint registration. Highlight delayed routing, poor SLA visibility, duplicate tickets, weak field coordination, and lack of public transparency.

### Slide 3: Solution Overview

Show CivicOps AI as an autonomous operations layer that classifies, routes, prioritizes, escalates, verifies, and reports.

### Slide 4: Users and Stakeholders

Cover citizens, admins, officers, supervisors, governance teams, and public viewers.

### Slide 5: Agent Architecture

Show the agent stack:

- Complaint Understanding
- Location Intelligence
- Department Routing
- Duplicate Detection
- Priority and Severity
- SLA Management
- Escalation
- Image Evidence
- Work Order
- Resolution Verification
- Predictive Risk
- Governance Reporting

### Slide 6: End-to-End Workflow

Show the flow:

Citizen Intake -> Agent Orchestrator -> Classification -> Location/Ward Mapping -> Department Routing -> Priority/SLA -> Duplicate Cluster -> Work Order -> Storage -> Dashboards -> Escalation -> Officer Closure -> Citizen Verification -> Governance Report

### Slide 7: Dashboard Experience

Show role-based modules:

- Citizen Portal
- Admin Control Center
- Field Officer Dashboard
- Supervisor Dashboard
- Intelligence Dashboard
- Governance Dashboard
- Public Transparency Page

### Slide 8: Data Flow and Integrations

Show how complaint data moves through frontend, API routes, agents, Supabase/local storage, notification audit, dashboards, and public reporting.

### Slide 9: Technology Stack

Cover Next.js, React, TypeScript, Supabase, PostgreSQL, OpenAI, Groq, Anthropic, Zod, Leaflet, localStorage fallback, and API routes.

### Slide 10: Additional Features

Highlight:

- GPS location support
- Chennai ward mapping
- Notification audit
- Closure proof
- Citizen reopen flow
- Predictive risk intelligence
- Public-safe transparency report
- Supabase-ready schema
- Local fallback demo reliability

### Slide 11: Expected Outcomes

Cover faster routing, better SLA compliance, reduced duplicate handling, improved field execution, citizen verification, and public accountability.

### Slide 12: Scalability and Future Scope

Cover PostGIS, authentication, RLS, real notifications, real vision AI, background jobs, queues, field workforce integrations, public APIs, and multi-city expansion.

### Slide 13: Closing Impact

Message: CivicOps AI turns civic grievance handling from passive ticketing into an active, transparent, and accountable city operations system.

## 16. Suggested Demo Narrative

Start with the Overview dashboard and say:

"This is the civic operations command center. It shows open issues, SLA risk, critical complaints, and selected incident details."

Then submit a citizen complaint:

"Garbage has not been collected in my street for 5 days near T. Nagar market. Bad smell is spreading and children pass through this lane every morning."

Explain:

"The citizen provides natural language. The system converts it into a structured civic incident with issue type, ward, department, priority, SLA, and duplicate cluster."

Show the agent trace:

"Every decision is explainable. We can see how the agents classified the issue, mapped the location, routed the department, checked duplicates, assigned SLA, and enabled escalation monitoring."

Show a critical complaint like an open manhole:

"An open manhole near a school is treated differently from a low-risk complaint. It receives critical priority, short SLA, and escalation readiness."

Show officer workflow:

"The field officer receives operational guidance, closure proof requirements, and status actions."

Show citizen verification:

"The citizen can confirm closure or reject it. If rejected, the complaint reopens and escalates."

Show intelligence dashboard:

"The system identifies hotspots and predicted risks, moving the city from reactive response to preventive operations."

Show governance report:

"Finally, the system produces public-safe reporting for accountability without exposing citizen private data."

## 17. Final Impact Statement

CivicOps AI demonstrates how agentic AI can transform civic grievance handling. Instead of a static portal that only records complaints, it becomes a city operations brain that understands issues, routes work, manages SLA risk, supports field execution, verifies closure with citizens, and publishes transparent governance metrics.

