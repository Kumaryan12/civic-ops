-- Adds fields introduced after the first PS-10 MVP schema.
-- Safe to run multiple times in Supabase SQL Editor.

alter table if exists complaints
  add column if not exists image_analysis jsonb,
  add column if not exists work_order jsonb,
  add column if not exists closure_note text,
  add column if not exists closure_image_url text,
  add column if not exists resolved_at timestamptz;
