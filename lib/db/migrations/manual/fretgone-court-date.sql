-- 禁止令开庭提醒（2026-12-22，workers/gmail/court-date.mjs）。只存邮箱、日期和进度，不存对方是谁、发生了什么。
-- hearing_on：开庭日；stage = ordered 时是命令的到期日。next_step / next_on：下一封提醒。
create table if not exists fretgone.court_date_case (
  reference text primary key,
  owner_email text not null,
  hearing_on date not null,
  served boolean not null default false,
  stage text not null default 'open' check (stage in ('open', 'ordered', 'closed')),
  next_step text,
  next_on date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists court_date_case_clock on fretgone.court_date_case (next_on) where stage <> 'closed';
