-- 让物业回话（2026-12-10，从 RI 案例 1yejsic 来）：替业主把一句话发给物业；两个工作日没回，
-- 业主的助理在物业当地工作时间打办公室座机（只打座机一类，Twilio 号码查询判断），最多两次。
-- stage: incomplete / waiting / calling / called / answered（物业回了邮件）/ letter_sent（不能打，给业主跟进信）/ closed
create table if not exists fretgone.follow_up_case (
  reference text primary key,
  owner_email text not null,
  owner_name text,
  home text,
  state text,
  hoa_name text,
  manager_email text,
  manager_phone text,
  need text,
  callable boolean not null default false,
  emailed_on date not null,
  call_due date not null,
  calls_made integer not null default 0,
  stage text not null default 'waiting',
  replied_at timestamptz,
  created_at timestamptz not null default now()
);
create table if not exists fretgone.follow_up_call (
  token text primary key,
  reference text not null references fretgone.follow_up_case (reference) on delete cascade,
  phone text not null,
  call_sid text,
  status text not null default 'placing',
  turns jsonb not null default '[]'::jsonb,
  result text,
  finished_at timestamptz,
  owner_told_at timestamptz,
  created_at timestamptz not null default now()
);
