-- 访问记录（2026-12-13）。写入见 lib/fretgone/visit.ts。
create table if not exists fretgone.visit (
  id bigserial primary key,
  created_at timestamptz not null default now(),
  ip text,
  country text,
  region text,
  city text,
  latitude text,
  longitude text,
  timezone text,
  postal text,
  ua text,
  referer text,
  language text,
  method text,
  path text,
  headers jsonb,
  client jsonb
);
create index if not exists visit_created_at on fretgone.visit (created_at desc);
