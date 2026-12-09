-- AI 秘书线上董事会会议（仅新增表）。
create table if not exists fretgone.board_meeting (
  id uuid primary key,
  initiator_email text not null,
  meeting_at timestamptz not null,
  tz text not null,
  verify_hash text not null,
  status text not null default 'pending' check (status in ('pending','sending','scheduled','failed')),
  meet_url text,
  package_key text,
  created_at timestamptz not null default now()
);
create table if not exists fretgone.board_meeting_member (
  meeting_id uuid not null references fretgone.board_meeting(id) on delete cascade,
  email text not null,
  token_hash text unique not null,
  name text,
  willing_signer boolean not null default false,
  willing_secretary boolean not null default false,
  vote text check (vote in ('yes','no')),
  manager_choice text check (manager_choice in ('keep','revoke')),
  voted_at timestamptz,
  signed_name text,
  signed_at timestamptz,
  primary key (meeting_id, email)
);
