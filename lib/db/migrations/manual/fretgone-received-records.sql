-- 收回来的材料先替用户读一遍（workers/gmail/received-records.mjs）。只新增，可重复执行。
-- 不存原件和全文：原件一直在邮箱里，这里只有文件名、摘出的短句和页码。

create table if not exists fretgone.received_case (
  case_key text primary key,
  owner_email text not null,
  to_emails text[] not null default '{}',
  subject text not null default '',
  letter text not null default '',
  items jsonb not null default '[]',
  sent_on date not null,
  last_from text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists fretgone.received_file (
  id bigserial primary key,
  case_key text not null references fretgone.received_case(case_key) on delete cascade,
  gmail_message_id text not null,
  part integer not null,
  filename text not null,
  mime_type text not null,
  byte_size bigint not null default 0,
  sha256 text,
  status text not null default 'pending' check (status in ('pending', 'reading', 'read', 'unread')),
  attempts integer not null default 0,
  error_code text,
  reading jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (gmail_message_id, part)
);
create index if not exists received_file_case_idx on fretgone.received_file (case_key);
create index if not exists received_file_open_idx on fretgone.received_file (id) where status in ('pending', 'reading');

create table if not exists fretgone.received_report (
  gmail_message_id text primary key,
  case_key text not null references fretgone.received_case(case_key) on delete cascade,
  status text not null check (status in ('sending', 'sent', 'failed', 'unknown')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
