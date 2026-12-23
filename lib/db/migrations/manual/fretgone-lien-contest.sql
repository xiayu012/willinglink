-- 对协会留置权提出异议的期限提醒（2026-12-23，workers/gmail/contest-lien.mjs）。
-- served_on：佛州是书记官寄出那天，印第安纳是协会收到那天。facts：留置权的登记信息（协会、业主、房子、县、册页），写下一份文书用。
create table if not exists fretgone.lien_contest_case (
  reference text primary key,
  owner_email text not null,
  state text not null,
  condo boolean not null default false,
  facts jsonb not null default '{}'::jsonb,
  served_on date not null,
  due_on date not null,
  stage text not null default 'open' check (stage in ('open', 'closed')),
  next_step text,
  next_on date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists lien_contest_case_clock on fretgone.lien_contest_case (next_on) where stage = 'open';
