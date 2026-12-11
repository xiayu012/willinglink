-- 申请装电动车充电桩（2026-12-11，从 VA 案例 1yg0lfc 来）：业主直接写信给董事会、抄送我们；
-- 我们记下寄出日和答复期限（加州 60 天不书面拒绝视为批准，其它州请 30 天内答复），到期提醒业主下一步。
-- location: own / assigned / common；stage: waiting / due_sent / closed；outcome: approved / denied / done
create table if not exists fretgone.ev_charger_case (
  reference text primary key,
  owner_email text not null,
  state text not null,
  kind text not null check (kind in ('hoa', 'condo')),
  location text not null check (location in ('own', 'assigned', 'common')),
  hoa_name text,
  sent_on date not null,
  due_on date not null,
  stage text not null default 'waiting',
  outcome text,
  created_at timestamptz not null default now()
);
