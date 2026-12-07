-- 修改章程功能（仅新增表，不改旧表）。上线前需人工在生产库执行；本 PR 不会自动执行。
begin;
create schema if not exists fretgone;
create table if not exists fretgone.amendment_campaign (
  id uuid primary key,
  public_key text unique not null,
  owner_hash text not null,
  owner_email text not null,
  owner_name text not null,
  board_email text not null,
  community text not null,
  state text not null check (state ~ '^[A-Z]{2}$'),
  title text not null,
  proposal text not null,
  total_units integer check (total_units is null or total_units between 1 and 100000),
  mail_state text not null default 'pending' check (mail_state in ('pending','sending','sent','unknown','failed')),
  gmail_thread_id text,
  created_at timestamptz not null default now()
);
create index if not exists amendment_campaign_board_recent
  on fretgone.amendment_campaign(board_email, created_at desc);
create table if not exists fretgone.amendment_response (
  campaign_id uuid not null references fretgone.amendment_campaign(id),
  unit_key text not null,
  unit text not null,
  name text not null,
  choice text not null check (choice in ('support','not_now','question')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (campaign_id, unit_key)
);
commit;
