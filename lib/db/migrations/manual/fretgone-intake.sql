-- 2026-12-12 总收件口（workers/gmail/intake.mjs）。
create table if not exists fretgone.intake_message (
  id bigserial primary key,
  channel text not null,
  source_ref text,
  sender text,
  body text not null,
  status text not null default 'new',
  tries int not null default 0,
  created_at timestamptz not null default now(),
  unique (channel, source_ref)
);
create table if not exists fretgone.intake_item (
  id bigserial primary key,
  message_id bigint not null references fretgone.intake_message(id) on delete cascade,
  kind text not null,
  summary text not null default '',
  status text not null default 'open',
  created_at timestamptz not null default now()
);
create table if not exists fretgone.intake_review (
  day text primary key,
  findings jsonb,
  message_count int,
  created_at timestamptz not null default now()
);
create table if not exists fretgone.intake_state (id int primary key, started_at timestamptz not null default now());
insert into fretgone.intake_state (id) values (1) on conflict do nothing;
