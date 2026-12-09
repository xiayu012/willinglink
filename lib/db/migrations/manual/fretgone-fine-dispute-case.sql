-- HOA 罚款异议的每个个案（jimmy 2026-12-09）：首页草稿到了 → 回异议信（stage letter），按业主回信和期限往下推。
-- stage: letter（异议信已发给业主）→ waiting（业主回 SENT，等董事会回应到 follow_due）
--        → followup_sent（到期没回音，已发跟进信）；任何时候回 HEARING 日期 → hearing → 前一天发清单 → reminded；
--        业主回 DONE 就 closed。
create table if not exists fretgone.fine_dispute_case (
  reference text primary key,
  owner_email text not null,
  owner_name text,
  state text not null,
  kind text not null check (kind in ('hoa', 'condo')),
  hoa_name text,
  fines text[] not null default '{}',
  stage text not null default 'letter',
  letter_sent_on date,
  follow_due date,
  hearing_on date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists fine_dispute_case_clock on fretgone.fine_dispute_case (stage, follow_due, hearing_on);
