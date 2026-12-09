-- 加州"靠法院让 HOA 交出记录"的每个个案：材料包发出后，按业主回信和期限往下推。
-- stage: packet（材料包已发）→ waiting（业主回 SENT，等 10 个工作日）→ final_sent（期限过了，已发最后通知）
--        → filing_sent（最后通知 10 天也过了，已发起诉材料）；业主随时回 GOT THEM 就 closed。
create table if not exists fretgone.court_records_case (
  reference text primary key,
  owner_email text not null,
  hoa_name text,
  records text[] not null default '{}',
  stage text not null default 'packet',
  request_sent_on date,
  due10 date,
  due30 date,
  final_sent_on date,
  final_due date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists court_records_case_clock on fretgone.court_records_case (stage, due10, final_due);
