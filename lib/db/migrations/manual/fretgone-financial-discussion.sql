-- Additive storage for HOA expense discussions.
create table if not exists fretgone.financial_discussion (
  id bigserial primary key,
  gmail_thread_id text not null unique,
  reference text not null unique,
  origin_message_id text not null unique,
  homeowner_email text not null,
  board_email text,
  created_at timestamptz not null default now()
);

create table if not exists fretgone.financial_discussion_message (
  gmail_message_id text primary key references fretgone.gmail_inbound_email(gmail_message_id),
  discussion_id bigint not null references fretgone.financial_discussion(id),
  sender_email text not null,
  body text not null,
  received_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists fretgone.financial_discussion_summary (
  id bigserial primary key,
  discussion_id bigint not null references fretgone.financial_discussion(id),
  through_message_id text not null references fretgone.financial_discussion_message(gmail_message_id),
  summary text not null,
  raw_output text not null,
  created_at timestamptz not null default now(),
  unique (discussion_id, through_message_id)
);

create table if not exists fretgone.financial_discussion_delivery (
  summary_id bigint primary key references fretgone.financial_discussion_summary(id),
  recipient_email text not null,
  status text not null check (status in ('sending', 'sent', 'unknown', 'failed')),
  sent_message_id text,
  updated_at timestamptz not null default now()
);

create table if not exists fretgone.financial_discussion_fixture_runs (
  run_id text primary key,
  status text not null,
  updated_at timestamptz not null default now()
);
