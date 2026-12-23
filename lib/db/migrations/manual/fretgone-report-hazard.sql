-- 向监管部门举报后的跟进（2026-12-23，workers/gmail/report-hazard.mjs）。
-- filed_on：举报那天。due_on：该有答复的那天（部门自己写明的天数，或我们请求的 10 个工作日）。
-- facts：地点和举报编号；举报正文不存这里。
create table if not exists fretgone.hazard_report (
  reference text primary key,
  owner_email text not null,
  state text not null,
  kind text not null check (kind in ('water', 'sewage', 'fire', 'building')),
  facts jsonb not null default '{}'::jsonb,
  filed_on date not null,
  due_on date not null,
  stage text not null default 'open' check (stage in ('open', 'found', 'up', 'closed')),
  next_step text,
  next_on date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists hazard_report_clock on fretgone.hazard_report (next_on) where stage <> 'closed';
