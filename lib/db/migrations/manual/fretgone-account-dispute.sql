-- 纠正 HOA 账户（2026-12-10）：付款入错账、滞纳金、赔偿扣款、分期还款。
-- stage: letter（信已发给业主）→ waiting（业主回 SENT，等到 follow_due）→ followup_sent（到期没回音，已发跟进信）；
--        业主回 DONE → closed。
create table if not exists fretgone.account_dispute_case (
  reference text primary key,
  owner_email text not null,
  owner_name text,
  state text not null,
  kind text not null check (kind in ('hoa', 'condo')),
  hoa_name text,
  home text,
  problems text[] not null default '{}',
  stage text not null default 'letter',
  letter_sent_on date,
  follow_due date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists account_dispute_case_clock on fretgone.account_dispute_case (stage, follow_due);
