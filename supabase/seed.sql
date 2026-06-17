-- CivicOps AI demo seed data.
-- Run after supabase/schema.sql. Safe to rerun.

insert into complaints (
  public_id,
  citizen_name,
  citizen_contact,
  title,
  description,
  issue_type,
  issue_label,
  urgency_signals,
  location_text,
  ward_name,
  municipality,
  latitude,
  longitude,
  department_name,
  severity_score,
  priority,
  status,
  verification_status,
  sla_hours,
  sla_deadline,
  duplicate_count,
  cluster_id,
  escalation_level,
  escalated_to,
  created_at,
  updated_at
)
values
  (
    'CMP-1001',
    'Demo Citizen',
    '9999999999',
    'Garbage accumulation near T. Nagar market',
    'Garbage has not been collected near T. Nagar market for 5 days. Bad smell is spreading.',
    'solid_waste_management',
    'Solid Waste Management',
    array['public health risk', 'delay reported'],
    'T. Nagar market',
    'Ward 133 - T. Nagar',
    'Greater Chennai Corporation - Zone 10 Kodambakkam',
    13.0418,
    80.2341,
    'Municipal Sanitation Unit',
    68,
    'Medium',
    'Assigned',
    'pending',
    48,
    now() + interval '15 hours',
    12,
    'CL-WARD133-WASTE',
    0,
    null,
    now() - interval '33 hours',
    now() - interval '31 hours'
  ),
  (
    'CMP-1002',
    'Demo Citizen',
    '9999999999',
    'Open manhole near school main road',
    'Open manhole on the main road near school. Vehicles are passing very close to it.',
    'open_manhole',
    'Open Manhole',
    array['safety hazard', 'school zone', 'traffic risk'],
    'Adyar main road near school',
    'Ward 174 - Adyar',
    'Greater Chennai Corporation - Zone 13 Adyar',
    13.0067,
    80.2578,
    'Public Works Department',
    94,
    'Critical',
    'In Progress',
    'pending',
    6,
    now() - interval '1 hour',
    3,
    'CL-WARD174-MANHOLE',
    1,
    'PWD Ward Supervisor',
    now() - interval '8 hours',
    now() - interval '2 hours'
  ),
  (
    'CMP-1003',
    'Demo Citizen',
    '9999999999',
    'Streetlight not working near Mylapore temple',
    'Streetlight not working near Mylapore temple. The area becomes dark after evening.',
    'streetlight_fault',
    'Streetlight Fault',
    array['night safety concern'],
    'Mylapore temple',
    'Ward 125 - Mylapore',
    'Greater Chennai Corporation - Zone 9 Teynampet',
    13.0339,
    80.2697,
    'Electrical Maintenance Department',
    52,
    'Medium',
    'Inspection Scheduled',
    'pending',
    72,
    now() + interval '38 hours',
    1,
    'CL-WARD125-STREETLIGHT',
    0,
    null,
    now() - interval '10 hours',
    now() - interval '4 hours'
  )
on conflict (public_id) do update set
  title = excluded.title,
  description = excluded.description,
  issue_type = excluded.issue_type,
  issue_label = excluded.issue_label,
  urgency_signals = excluded.urgency_signals,
  location_text = excluded.location_text,
  ward_name = excluded.ward_name,
  municipality = excluded.municipality,
  latitude = excluded.latitude,
  longitude = excluded.longitude,
  department_name = excluded.department_name,
  severity_score = excluded.severity_score,
  priority = excluded.priority,
  status = excluded.status,
  verification_status = excluded.verification_status,
  sla_hours = excluded.sla_hours,
  sla_deadline = excluded.sla_deadline,
  duplicate_count = excluded.duplicate_count,
  cluster_id = excluded.cluster_id,
  escalation_level = excluded.escalation_level,
  escalated_to = excluded.escalated_to,
  updated_at = excluded.updated_at;

delete from complaint_updates
where complaint_id in (
  select id from complaints where public_id in ('CMP-1001', 'CMP-1002', 'CMP-1003')
);

delete from agent_traces
where complaint_id in (
  select id from complaints where public_id in ('CMP-1001', 'CMP-1002', 'CMP-1003')
);

insert into complaint_updates (complaint_id, status, note, actor_label, created_at)
select id, 'Reported', 'Complaint registered by citizen.', 'Citizen Portal', now() - interval '33 hours'
from complaints where public_id = 'CMP-1001'
union all
select id, 'Assigned', 'Assigned to Municipal Sanitation Unit.', 'Routing Agent', now() - interval '31 hours'
from complaints where public_id = 'CMP-1001'
union all
select id, 'Reported', 'Critical hazard complaint registered.', 'Citizen Portal', now() - interval '8 hours'
from complaints where public_id = 'CMP-1002'
union all
select id, 'Assigned', 'Emergency SLA applied.', 'SLA Agent', now() - interval '8 hours'
from complaints where public_id = 'CMP-1002'
union all
select id, 'In Progress', 'Field team dispatched.', 'Admin Officer', now() - interval '2 hours'
from complaints where public_id = 'CMP-1002'
union all
select id, 'Reported', 'Streetlight fault registered by citizen.', 'Citizen Portal', now() - interval '10 hours'
from complaints where public_id = 'CMP-1003'
union all
select id, 'Inspection Scheduled', 'Electrical inspection scheduled.', 'Workflow Tracking Agent', now() - interval '4 hours'
from complaints where public_id = 'CMP-1003';

insert into agent_traces (complaint_id, agent_name, decision, confidence, detail)
select id, 'Complaint Understanding Agent', 'Detected solid waste issue', 0.94, 'Keywords found: garbage, not collected, bad smell.'
from complaints where public_id = 'CMP-1001'
union all
select id, 'Duplicate Detection Agent', 'Merged with active civic incident', 0.88, '12 similar complaints found in Ward 133 - T. Nagar.'
from complaints where public_id = 'CMP-1001'
union all
select id, 'Priority & Severity Agent', 'Marked as Critical', 0.96, 'Open manhole near school creates immediate safety risk.'
from complaints where public_id = 'CMP-1002'
union all
select id, 'Escalation Agent', 'Escalation triggered', 0.91, 'SLA deadline crossed for a critical issue.'
from complaints where public_id = 'CMP-1002'
union all
select id, 'Location Intelligence Agent', 'Mapped complaint to Ward 125 - Mylapore', 0.84, 'Mylapore temple mapped to Greater Chennai Corporation - Zone 9 Teynampet.'
from complaints where public_id = 'CMP-1003'
union all
select id, 'Department Routing Agent', 'Assigned to Electrical Maintenance Department', 0.94, 'Streetlight faults are handled by the electrical department.'
from complaints where public_id = 'CMP-1003';
