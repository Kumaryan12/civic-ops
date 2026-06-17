alter table complaints
add column if not exists notification_audit jsonb not null default '[]'::jsonb;
