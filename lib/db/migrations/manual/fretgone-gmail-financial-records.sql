-- Financial-record analysis, private to the homeowner who initiated the request.
-- Apply after fretgone-gmail-receipts.sql and fretgone-gmail-polling.sql.
-- This migration is additive and safe to re-run.

create schema if not exists fretgone;

create table if not exists fretgone.financial_records_case (
  id bigserial primary key,
  gmail_thread_id text not null unique,
  source_gmail_message_id text not null unique,
  homeowner_email text not null,
  status text not null default 'open' check (status in ('open', 'needs_review', 'complete')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists fretgone.financial_records_attachment (
  id bigserial primary key,
  case_id bigint references fretgone.financial_records_case(id),
  gmail_message_id text not null references fretgone.gmail_inbound_email(gmail_message_id),
  gmail_thread_id text not null,
  gmail_attachment_id text not null,
  filename text not null,
  mime_type text not null,
  byte_size bigint not null default 0,
  sha256 text,
  status text not null default 'pending'
    check (status in ('pending', 'processing', 'analyzed', 'needs_ocr', 'unsupported', 'too_large', 'failed', 'unlinked')),
  attempt_count integer not null default 0,
  error_code text,
  analysis jsonb,
  model_id text,
  prompt_version text,
  analyzed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (gmail_message_id, gmail_attachment_id)
);

create index if not exists financial_records_attachment_pending_idx
  on fretgone.financial_records_attachment (status, created_at)
  where status in ('pending', 'processing');

create index if not exists financial_records_attachment_case_idx
  on fretgone.financial_records_attachment (case_id, gmail_message_id);

create table if not exists fretgone.financial_records_report_delivery (
  id bigserial primary key,
  case_id bigint not null references fretgone.financial_records_case(id),
  gmail_message_id text not null references fretgone.gmail_inbound_email(gmail_message_id),
  recipient_email text not null,
  status text not null check (status in ('sending', 'sent', 'unknown', 'failed')),
  sent_message_id text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (case_id, gmail_message_id)
);
