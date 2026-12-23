-- 起诉前法定要约的期限提醒（2026-12-23，workers/gmail/presuit-offer.mjs）。
-- clock_on：期限从哪天算（佛州是寄出那天，加州、俄勒冈、威斯康星是收到那天，印第安纳是通知上的日期）。
-- role：send 我方发出，reply 我方收到。facts：双方名字和是不是协会一方，争议内容不存。
create table if not exists fretgone.presuit_case (
  reference text primary key,
  owner_email text not null,
  state text not null,
  condo boolean not null default false,
  role text not null default 'send' check (role in ('send', 'reply')),
  facts jsonb not null default '{}'::jsonb,
  clock_on date not null,
  due_on date not null,
  stage text not null default 'open' check (stage in ('open', 'agreed', 'closed')),
  next_step text,
  next_on date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists presuit_case_clock on fretgone.presuit_case (next_on) where stage <> 'closed';
