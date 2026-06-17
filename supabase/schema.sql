-- CivicOps AI Supabase Schema
-- Run this inside Supabase SQL Editor.

create extension if not exists "uuid-ossp";

-- -----------------------------
-- Profiles
-- -----------------------------
create table if not exists profiles (
  id uuid primary key,
  full_name text,
  phone text,
  role text not null default 'citizen'
    check (role in ('citizen', 'admin', 'officer', 'supervisor', 'public_viewer')),
  department_id uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- -----------------------------
-- Departments
-- -----------------------------
create table if not exists departments (
  id uuid primary key default uuid_generate_v4(),
  slug text unique not null,
  name text not null,
  issue_types text[] not null default '{}',
  supervisor_name text,
  supervisor_email text,
  escalation_officer_name text,
  escalation_officer_email text,
  created_at timestamptz not null default now()
);

-- -----------------------------
-- Wards
-- -----------------------------
create table if not exists wards (
  id uuid primary key default uuid_generate_v4(),
  slug text unique not null,
  name text not null,
  municipality text not null,
  latitude numeric not null,
  longitude numeric not null,
  boundary_geojson jsonb,
  created_at timestamptz not null default now()
);

-- -----------------------------
-- Complaints
-- -----------------------------
create table if not exists complaints (
  id uuid primary key default uuid_generate_v4(),
  public_id text unique not null,

  citizen_id uuid references profiles(id) on delete set null,
  citizen_name text,
  citizen_contact text,

  title text not null,
  description text not null,
  image_url text,
  image_hint text,
  image_analysis jsonb,
  work_order jsonb,
  notification_audit jsonb not null default '[]'::jsonb,
  closure_note text,
  closure_image_url text,
  resolved_at timestamptz,

  issue_type text not null,
  issue_label text not null,
  urgency_signals text[] not null default '{}',

  location_text text not null,
  ward_id uuid references wards(id) on delete set null,
  ward_name text not null,
  municipality text not null,
  latitude numeric not null,
  longitude numeric not null,
  location_source text not null default 'manual',
  location_accuracy numeric,

  department_id uuid references departments(id) on delete set null,
  department_name text not null,

  severity_score int not null default 0 check (severity_score >= 0 and severity_score <= 100),
  priority text not null check (priority in ('Low', 'Medium', 'High', 'Critical')),

  status text not null default 'Reported'
    check (status in (
      'Reported',
      'Assigned',
      'In Progress',
      'Inspection Scheduled',
      'Resolved',
      'Citizen Verified',
      'Closed'
    )),

  verification_status text not null default 'pending'
    check (verification_status in ('pending', 'verified', 'reopened')),

  sla_hours int not null default 72,
  sla_deadline timestamptz not null,

  duplicate_count int not null default 0,
  cluster_id text not null,

  escalation_level int not null default 0,
  escalated_to text,

  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table complaints
add column if not exists location_source text default 'manual';

alter table complaints
add column if not exists location_accuracy numeric;

alter table complaints
add column if not exists notification_audit jsonb not null default '[]'::jsonb;

-- -----------------------------
-- Complaint Updates
-- -----------------------------
create table if not exists complaint_updates (
  id uuid primary key default uuid_generate_v4(),
  complaint_id uuid not null references complaints(id) on delete cascade,
  status text not null,
  note text not null,
  updated_by uuid references profiles(id) on delete set null,
  actor_label text not null default 'System',
  created_at timestamptz not null default now()
);

-- -----------------------------
-- Agent Traces
-- -----------------------------
create table if not exists agent_traces (
  id uuid primary key default uuid_generate_v4(),
  complaint_id uuid not null references complaints(id) on delete cascade,
  agent_name text not null,
  decision text not null,
  confidence numeric not null default 0,
  detail text not null,
  raw_output jsonb,
  created_at timestamptz not null default now()
);

-- -----------------------------
-- Escalations
-- -----------------------------
create table if not exists escalations (
  id uuid primary key default uuid_generate_v4(),
  complaint_id uuid not null references complaints(id) on delete cascade,
  level int not null,
  reason text not null,
  escalated_to text not null,
  status text not null default 'open'
    check (status in ('open', 'acknowledged', 'resolved')),
  created_at timestamptz not null default now()
);

-- -----------------------------
-- Complaint Clusters
-- -----------------------------
create table if not exists complaint_clusters (
  id uuid primary key default uuid_generate_v4(),
  cluster_key text unique not null,
  issue_type text not null,
  issue_label text not null,
  ward_name text not null,
  department_name text not null,
  latitude numeric not null,
  longitude numeric not null,
  complaint_count int not null default 0,
  citizen_signal_count int not null default 0,
  priority text not null default 'Low',
  status text not null default 'active'
    check (status in ('active', 'resolved', 'closed')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- -----------------------------
-- Predicted Risks
-- -----------------------------
create table if not exists predicted_risks (
  id uuid primary key default uuid_generate_v4(),
  risk_type text not null,
  label text not null,
  ward_name text not null,
  municipality text not null,
  latitude numeric not null,
  longitude numeric not null,
  risk_score int not null check (risk_score >= 0 and risk_score <= 100),
  source text not null,
  reason text not null,
  recommended_action text not null,
  forecast_window_hours int not null,
  created_at timestamptz not null default now()
);

-- -----------------------------
-- Governance Reports
-- -----------------------------
create table if not exists governance_reports (
  id uuid primary key default uuid_generate_v4(),
  title text not null,
  report_period text not null,
  metrics jsonb not null,
  generated_text text not null,
  created_at timestamptz not null default now()
);

-- -----------------------------
-- Helpful indexes
-- -----------------------------
create index if not exists complaints_public_id_idx on complaints(public_id);
create index if not exists complaints_status_idx on complaints(status);
create index if not exists complaints_priority_idx on complaints(priority);
create index if not exists complaints_ward_name_idx on complaints(ward_name);
create index if not exists complaints_department_name_idx on complaints(department_name);
create index if not exists complaints_cluster_id_idx on complaints(cluster_id);
create index if not exists complaints_created_at_idx on complaints(created_at desc);
create index if not exists complaint_updates_complaint_id_idx on complaint_updates(complaint_id);
create index if not exists agent_traces_complaint_id_idx on agent_traces(complaint_id);

-- -----------------------------
-- Seed Departments
-- -----------------------------
insert into departments (
  slug,
  name,
  issue_types,
  supervisor_name,
  supervisor_email,
  escalation_officer_name,
  escalation_officer_email
)
values
  (
    'sanitation',
    'Municipal Sanitation Unit',
    array['solid_waste_management', 'illegal_dumping'],
    'Sanitation Supervisor',
    'sanitation.supervisor@civicops.demo',
    'Zone Health Officer',
    'health.officer@civicops.demo'
  ),
  (
    'water',
    'Water Supply Board',
    array['water_leakage'],
    'Water Works Supervisor',
    'water.supervisor@civicops.demo',
    'Assistant Engineer - Water',
    'water.engineer@civicops.demo'
  ),
  (
    'electrical',
    'Electrical Maintenance Department',
    array['streetlight_fault', 'traffic_signal_fault'],
    'Electrical Field Supervisor',
    'electrical.supervisor@civicops.demo',
    'Electrical Executive Engineer',
    'electrical.engineer@civicops.demo'
  ),
  (
    'public_works',
    'Public Works Department',
    array['road_pothole', 'open_manhole'],
    'PWD Ward Supervisor',
    'pwd.supervisor@civicops.demo',
    'PWD Executive Engineer',
    'pwd.engineer@civicops.demo'
  ),
  (
    'drainage',
    'Drainage & Stormwater Department',
    array['drainage_overflow'],
    'Drainage Supervisor',
    'drainage.supervisor@civicops.demo',
    'Stormwater Zonal Officer',
    'stormwater.officer@civicops.demo'
  ),
  (
    'general',
    'Municipal Civic Response Cell',
    array['other'],
    'Civic Response Supervisor',
    'civic.supervisor@civicops.demo',
    'Municipal Nodal Officer',
    'nodal.officer@civicops.demo'
  )
on conflict (slug) do nothing;

-- -----------------------------
-- Seed Wards
-- -----------------------------
insert into wards (
  slug,
  name,
  municipality,
  latitude,
  longitude
)
values
  ('t-nagar', 'Ward 133 - T. Nagar', 'Greater Chennai Corporation - Zone 10 Kodambakkam', 13.0418, 80.2341),
  ('mylapore', 'Ward 125 - Mylapore', 'Greater Chennai Corporation - Zone 9 Teynampet', 13.0339, 80.2697),
  ('adyar', 'Ward 174 - Adyar', 'Greater Chennai Corporation - Zone 13 Adyar', 13.0067, 80.2578),
  ('velachery', 'Ward 179 - Velachery', 'Greater Chennai Corporation - Zone 13 Adyar', 12.9815, 80.2180),
  ('anna-nagar', 'Ward 102 - Anna Nagar', 'Greater Chennai Corporation - Zone 8 Anna Nagar', 13.0850, 80.2101),
  ('royapuram', 'Ward 57 - Royapuram', 'Greater Chennai Corporation - Zone 5 Royapuram', 13.1041, 80.2936),
  ('alandur', 'Ward 162 - Alandur', 'Greater Chennai Corporation - Zone 12 Alandur', 13.0025, 80.2006),
  ('sholinganallur', 'Ward 198 - Sholinganallur', 'Greater Chennai Corporation - Zone 15 Sholinganallur', 12.9010, 80.2279)
on conflict (slug) do nothing;
