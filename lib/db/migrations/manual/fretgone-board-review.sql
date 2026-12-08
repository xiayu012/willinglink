-- 董事会定期财务审查邮件（仅新增表，不改旧表）。
create table if not exists fretgone.board_review (
  gmail_message_id text primary key,
  gmail_thread_id text not null,
  board_email text not null,
  state text,
  status text not null default 'pending' check (status in ('pending','processing','sending','sent','unknown','failed')),
  attempt_count integer not null default 0,
  result jsonb,
  sent_message_id text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
