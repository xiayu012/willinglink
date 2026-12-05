-- FretGone visual inspection reports. Apply once in Neon SQL Editor or with:
-- psql "$POSTGRES_URL" -f lib/db/migrations/manual/fretgone-visual-inspection.sql
-- Safe to run again. Apply only after reviewing the app and confirming the
-- production database target.
--
-- Privacy boundary: raw photos are never stored. Only derived findings, the
-- SHA-256 of the original still, standards metadata/versions, prompt/model
-- versions, and timestamps are retained. The public token is opaque and is the
-- only key the report page reads.

create schema if not exists fretgone;

create table if not exists fretgone.visual_inspection_report (
  id                uuid primary key default gen_random_uuid(),
  public_token      text not null unique,
  cache_key         text not null unique,
  image_sha256      text not null,
  standard_ids      text[] not null,
  standard_versions jsonb not null,
  prompt_version    text not null,
  model             text not null,
  result            jsonb not null,
  answers           jsonb not null,
  questions         jsonb not null,
  created_at        timestamptz not null default now()
);

create index if not exists visual_inspection_report_created_at_idx
  on fretgone.visual_inspection_report (created_at desc);

-- Fixed-window counters keep the unauthenticated endpoints from creating
-- unbounded charges. Rows are tiny and can be pruned by age when convenient.
create table if not exists fretgone.visual_inspection_rate_limit (
  bucket_key   text not null,
  window_start timestamptz not null,
  count        integer not null,
  primary key (bucket_key, window_start)
);

create index if not exists visual_inspection_rate_limit_window_idx
  on fretgone.visual_inspection_rate_limit (window_start);
