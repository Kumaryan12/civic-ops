alter table complaints
add column if not exists location_source text default 'manual';

alter table complaints
add column if not exists location_accuracy numeric;
