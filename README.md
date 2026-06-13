# CivicOps AI

Autonomous Civic Grievance and Urban Operations MVP for Agentic AI Hackathon 2026 PS-10.

## What this MVP includes

- Citizen complaint intake form
- Complaint Understanding Agent
- Location Intelligence Agent
- Department Routing Agent
- Priority and Severity Agent
- Duplicate Detection Agent
- SLA Management Agent
- Escalation Agent
- Admin civic control center
- City heatmap style visualization
- Status lifecycle tracking
- Transparency report generator
- Local browser persistence using `localStorage`

This first version intentionally avoids external API dependencies so it can run immediately during a hackathon demo.

## Run locally

```bash
npm install
npm run dev
```

Then open:

```text
http://localhost:3000
```

## Demo flow

1. Open Citizen Intake.
2. Submit the default garbage complaint near Sector 14.
3. The system opens the Operations Dashboard.
4. Show the agent decision trace.
5. Select the open manhole complaint to show critical SLA breach.
6. Click Escalate.
7. Open Transparency Report and copy the generated governance report.

## Suggested pitch line

Most civic platforms stop at complaint registration. CivicOps AI acts as an autonomous civic operations layer that understands, routes, prioritizes, tracks, escalates, verifies, and reports every issue.

## How to upgrade after MVP

### Add real database

Use Supabase PostgreSQL tables:

```sql
create table complaints (
  id text primary key,
  citizen_name text,
  contact text,
  description text not null,
  issue_type text not null,
  issue_label text not null,
  location_text text,
  latitude double precision,
  longitude double precision,
  ward text,
  department text,
  severity_score integer,
  priority text,
  status text,
  sla_hours integer,
  sla_deadline timestamptz,
  created_at timestamptz default now(),
  updated_at timestamptz default now(),
  cluster_id text,
  duplicate_count integer default 0,
  escalation_level integer default 0,
  escalation_reason text,
  agent_trace jsonb
);
```

### Add LLM agent calls

Replace the functions in `lib/agents.ts` with API calls for:

- issue classification
- urgency signal extraction
- plain-language work order generation
- governance report narration

Keep the current rule-based layer as a fallback.

### Add map integration

Use Leaflet or React Leaflet for actual city maps.

### Add image analysis

Citizen uploads image, AI detects pothole, garbage, waterlogging, streetlight, or manhole risk.

## Project structure

```text
app/
  globals.css
  layout.tsx
  page.tsx
components/
  CivicOpsApp.tsx
lib/
  agents.ts
  data.ts
types/
  index.ts
```
