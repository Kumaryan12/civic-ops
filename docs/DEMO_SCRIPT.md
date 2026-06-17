# CivicOps AI Demo Script

This script is designed for a 4 to 6 minute hackathon demo. The goal is to show
that CivicOps AI is not just a complaint portal. It is an autonomous civic
operations control center that understands complaints, routes work, tracks SLA
risk, escalates delays, verifies closure, and generates public transparency
reports.

## Setup Checklist

Before demo:

1. Run the app.

   ```bash
   npm run dev
   ```

2. Open the app at:

   ```text
   http://localhost:3000
   ```

3. Click reset demo if previous local data makes the flow messy.
4. Keep the browser zoom at a comfortable level for the projector.
5. Optional: configure Supabase or LLM keys, but do not depend on them for the
   main demo. The deterministic fallback mode is reliable.

## Opening Pitch

"Most civic grievance platforms stop at complaint registration. CivicOps AI acts
as an autonomous civic operations layer. It understands a citizen complaint,
maps it to location and department, assigns severity and SLA, detects duplicate
hotspots, escalates delays, guides field officers, verifies closure with the
citizen, and produces transparency reports for governance."

## Demo Flow

### 1. Start With The Overview

Open the Overview tab.

Say:

"This is the civic operations control center. It gives city administrators a
live view of complaints, critical issues, SLA risk, department performance, and
the selected incident."

Point out:

- Open complaint count
- SLA risk count
- Critical open count
- Selected complaint summary

### 2. Submit A Citizen Complaint

Open the Citizen tab.

Use this complaint:

```text
Garbage has not been collected in my street for 5 days near T. Nagar market.
Bad smell is spreading and children pass through this lane every morning.
```

Location:

```text
T. Nagar market
```

Optional image hint:

```text
Visible garbage pile and overflowing bins
```

Submit the complaint.

Say:

"The citizen only gives natural language. The system converts that into a
structured civic incident."

Expected outcome:

- Issue type: Solid Waste Management
- Ward: Ward 133 - T. Nagar
- Department: Municipal Sanitation Unit
- Priority: Medium or High depending on signals
- SLA: sanitation timeline
- Duplicate cluster: Ward 133 waste cluster

### 3. Show Agent Trace

The app should move to the Admin control center after submission. Select the new
complaint if it is not already selected.

Say:

"Every operational decision is explainable. The agent trace shows how the system
classified the complaint, mapped the location, routed the department, detected
duplicates, assigned SLA, and enabled escalation monitoring."

Point out:

- Complaint Understanding Agent
- Location Intelligence Agent
- Department Routing Agent
- Duplicate Detection Agent
- Priority and Severity Agent
- SLA Management Agent
- Master Orchestrator

### 4. Show Critical SLA Escalation

Select the seed complaint:

```text
CMP-1002 - Open manhole near school main road
```

Say:

"Now compare that with a high-risk civic hazard. An open manhole near a school
is not treated like a broken bench. It has immediate safety risk, a short SLA,
and supervisor escalation."

Point out:

- Priority: Critical
- SLA breached or at risk
- Escalation level
- Assigned department: Public Works Department

Click Escalate if available.

Say:

"The escalation agent moves this from normal queue handling to supervisor
attention because delay can become a public safety incident."

### 5. Show Officer Workflow

Open the Officer tab.

Say:

"The field officer does not just receive a ticket. They receive operational
guidance: what action to take, safety protocol, checklist, and closure proof."

Point out:

- Work order card
- Field checklist
- Closure proof fields
- Progress status action

Optional action:

- Progress the complaint one status forward.
- Add a closure note if the selected complaint is ready for closure.

### 6. Show Citizen Verification

Return to Citizen or Admin for a resolved complaint if one is available.

Say:

"Closure is not only an internal officer action. The citizen can verify the
resolution or reject it, which reopens the issue. This helps prevent false
closure."

Point out:

- Citizen verification state
- Reopened/resolved behavior if demonstrated

### 7. Show Intelligence Dashboard

Open the Intelligence tab.

Say:

"The system also looks beyond individual tickets. It detects hotspots and
predicts operational risks such as repeated waste complaints, SLA breach risk,
rainfall-linked drainage risk, and night-time streetlight safety risk."

Point out:

- Heatmap or city map
- Predicted risks
- SLA risk queue
- Critical open queue

### 8. Generate Governance Report

Open the Governance tab and generate the report.

Say:

"Finally, the transparency reporting agent converts operational data into a
public-safe governance brief: total complaints, resolved count, SLA compliance,
top issue categories, ward-level performance, department performance, and
recommendations."

Point out:

- Total complaints
- Resolved and pending counts
- SLA compliance rate
- Department efficiency score
- Recommendations

### 9. Show Public Transparency Page

Open:

```text
http://localhost:3000/transparency
```

Say:

"This is the public-facing version. It removes citizen names, contact details,
and raw complaint text, while still publishing the accountability metrics a city
can safely share: SLA compliance, ward hotspots, department performance, issue
categories, and recent escalations."

Point out:

- Public-safe badge
- Last updated timestamp
- Ward hotspots
- Department efficiency
- Recent escalations
- Published governance brief

## Closing Line

"CivicOps AI turns grievance handling from a passive ticketing system into an
active civic operations layer: classify, route, prioritize, track, escalate,
verify, and report."

## Backup Demo Scenarios

Use these if you want to show variety or recover from a messy browser state.

### Scenario A: Water Leakage

Complaint:

```text
Water leakage near main road has been flowing since morning and traffic is
slowing down.
```

Expected:

- Issue: Water Leakage
- Department: Water Supply Board
- SLA: 24 hours or shorter for high priority
- Risk signals: traffic impact, water utility disruption

### Scenario B: Streetlight Fault

Complaint:

```text
Streetlight not working near Mylapore temple. The area is completely dark after
evening and people feel unsafe.
```

Expected:

- Issue: Streetlight Fault
- Department: Electrical Maintenance Department
- Risk: night-time safety
- Intelligence dashboard may show night safety prediction

### Scenario C: Open Manhole

Complaint:

```text
Open manhole on the main road near school. Children and vehicles are passing
very close to it.
```

Expected:

- Issue: Open Manhole
- Department: Public Works Department
- Priority: Critical
- SLA: emergency response window
- Escalation: high-risk safety queue

## Judge Questions And Suggested Answers

### Is this only a ticketing system?

No. A ticketing system records a complaint. CivicOps AI makes operational
decisions: classification, location mapping, department routing, severity, SLA,
duplicate clustering, escalation, work-order guidance, verification, and
governance reporting.

### What happens if AI APIs fail?

The deterministic fallback agents keep the demo and core workflow running. LLMs
enhance reasoning and narration, but they are not required for correctness.

### How would this become production-ready?

Add Supabase Auth and RLS, connect real municipal GIS, enable SMS/email
notifications, add computer vision for image evidence, and create tests around
agent decisions and SLA workflows.

### How does it support transparency?

The Governance dashboard summarizes complaint volume, resolution rate, SLA
compliance, average resolution time, top issues, ward reports, department
reports, and recommendations.

### How are duplicates handled?

The duplicate detection agent groups active complaints with the same issue type
and ward into a shared civic incident cluster. This helps administrators solve
one real-world problem instead of processing many isolated tickets.

## Timing Guide

- 0:00 to 0:30: opening pitch and overview
- 0:30 to 1:30: citizen complaint submission
- 1:30 to 2:15: agent trace and routing explanation
- 2:15 to 3:00: critical SLA escalation
- 3:00 to 3:45: officer workflow and citizen verification
- 3:45 to 4:30: intelligence dashboard
- 4:30 to 5:15: governance report
- 5:15 to 5:45: public transparency page and closing

## Final Reminder

Keep the story focused on the civic operations loop. Judges should leave with
one clear idea: this system does not just collect complaints, it helps a city
resolve them.
