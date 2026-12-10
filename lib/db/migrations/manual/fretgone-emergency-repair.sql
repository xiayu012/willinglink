-- 自管董事会的紧急维修值班（2026-12-10）。
-- emergency_plan.status: incomplete（缺董事或金额上限，没发）/ proposed（等董事过半数 APPROVE）/ active（生效，可以报修）。
-- emergency_report.status: open（全体董事都收到了，等 TAKE）→ taken → closed（接手董事回 DONE 金额）；
-- open 超过 30 分钟写 escalated_at（只提醒一次）。
create table if not exists fretgone.emergency_plan (
  reference text primary key,
  organizer_email text not null,
  community text,
  cap integer,
  owner_may_call boolean not null default false,
  vendors text[] not null default '{}',
  definition text not null,
  status text not null default 'proposed',
  adopted_at timestamptz,
  next_report integer not null default 1,
  created_at timestamptz not null default now()
);

create table if not exists fretgone.emergency_plan_director (
  reference text not null references fretgone.emergency_plan (reference) on delete cascade,
  email text not null,
  name text not null,
  phone text,
  position integer not null,
  vote text check (vote in ('approve', 'no')),
  voted_at timestamptz,
  primary key (reference, email)
);

create table if not exists fretgone.emergency_report (
  reference text not null references fretgone.emergency_plan (reference) on delete cascade,
  number integer not null,
  reporter_email text not null,
  what text,
  location text,
  phone text,
  status text not null default 'open',
  taken_by text,
  taken_at timestamptz,
  cost numeric,
  escalated_at timestamptz,
  closed_at timestamptz,
  created_at timestamptz not null default now(),
  primary key (reference, number)
);
create index if not exists emergency_report_open on fretgone.emergency_report (status, created_at) where status = 'open';
