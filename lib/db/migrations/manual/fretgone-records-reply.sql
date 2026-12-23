-- 董事会答复业主查账请求的期限提醒（2026-12-23，workers/gmail/records-reply.mjs）。
-- facts：给了哪几样、请求人的称呼；只写给董事会，不写给请求人。
create table if not exists fretgone.records_reply_case (
  reference text primary key,
  board_email text not null,
  state text not null,
  condo boolean not null default false,
  recipients text[] not null default '{}',
  facts jsonb not null default '{}'::jsonb,
  received_on date not null,
  due_on date not null,
  stage text not null default 'open' check (stage in ('open', 'closed')),
  next_step text,
  next_on date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists records_reply_case_clock on fretgone.records_reply_case (next_on) where stage <> 'closed';
