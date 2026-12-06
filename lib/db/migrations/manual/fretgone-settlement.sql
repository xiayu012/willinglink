begin;
create schema if not exists fretgone;
create table if not exists fretgone.settlement_case (
  id uuid primary key,
  access_hash text not null,
  forward_key text unique not null,
  owner_email text not null,
  hoa_email text,
  state text not null check (state ~ '^[A-Z]{2}$'),
  summary text not null,
  version integer not null default 1,
  data jsonb not null default '{}' check (jsonb_typeof(data) = 'object'),
  gmail_thread_id text unique,
  created_at timestamptz not null default now()
);
create table if not exists fretgone.settlement_evidence (
  id uuid primary key,
  case_id uuid not null references fretgone.settlement_case(id),
  name text not null,
  type text not null,
  original bytea not null,
  digest text not null,
  created_at timestamptz not null default now(),
  unique(case_id, digest)
);
alter table fretgone.settlement_evidence
  add column if not exists created_at timestamptz not null default now();
create index if not exists settlement_evidence_recent
  on fretgone.settlement_evidence(case_id, created_at desc, id desc);
create table if not exists fretgone.settlement_mail (
  gmail_message_id text primary key,
  case_id uuid not null references fretgone.settlement_case(id),
  party text not null check (party in ('owner','hoa')),
  rfc_message_id text,
  subject text not null,
  body text not null,
  received_at timestamptz not null
);
create index if not exists settlement_mail_timeline on fretgone.settlement_mail(case_id, received_at);
create table if not exists fretgone.settlement_intake_rate (
  bucket text primary key,
  count integer not null
);
commit;
