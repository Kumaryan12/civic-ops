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

For direct API smoke testing, open:

```text
http://localhost:3000/backend-test
```

For the read-only public transparency report, open:

```text
http://localhost:3000/transparency
```

## Configure Supabase

The app runs in local demo mode by default. To switch it to Supabase mode:

1. Create a Supabase project.
2. Open Supabase SQL Editor and run `supabase/schema.sql`.
3. Run `supabase/seed.sql` if you want the demo complaints in the database.
4. If you already ran an older schema, also run the SQL inside
   `supabase/migrations/20260613_add_operational_evidence_columns.sql`.

5. Create `.env.local` in the project root:

```bash
NEXT_PUBLIC_SUPABASE_URL=your_project_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_service_role_key
```

The values are in Supabase Project Settings -> API. Keep
`SUPABASE_SERVICE_ROLE_KEY` server-only and never expose it in frontend code.

6. Restart the dev server:

```bash
npm run dev
```

Open `/api/system/health`; `databaseMode` should read `supabase-ready`.

## Configure LLM Agents

The app works without LLM keys by using deterministic fallback agents. To enable
LLM reasoning:

```bash
LLM_PROVIDER=groq
GROQ_API_KEY=your_groq_key
GROQ_MODEL=llama-3.3-70b-versatile
```

Groq uses an OpenAI-compatible API endpoint under the hood, so no extra package
is required. If your Groq console shows a different active model, update
`GROQ_MODEL`.

Or:

```bash
LLM_PROVIDER=openai
OPENAI_API_KEY=your_openai_key
OPENAI_MODEL=gpt-4o-mini
```

Or:

```bash
LLM_PROVIDER=anthropic
ANTHROPIC_API_KEY=your_anthropic_key
ANTHROPIC_MODEL=claude-3-5-sonnet-latest
```

Restart the dev server after changing `.env.local`. Open `/api/system/health`;
`llmConfigured` should be `true`.

LLMs currently enhance:

- complaint reasoning and risk explanation
- field officer work-order generation
- public-safe governance report briefs

The deterministic agents remain active as guardrails and fallback behavior.

## Demo flow

1. Open Citizen Intake.
2. Submit the default garbage complaint near T. Nagar.
3. The system opens the Operations Dashboard.
4. Show the agent decision trace.
5. Select the open manhole complaint to show critical SLA breach.
6. Click Escalate.
7. Open Transparency Report and copy the generated governance report.
8. Open `/transparency` to show the public-safe city report without citizen PII.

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
