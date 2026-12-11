-- 把维修办下来（2026-12-11，CA 1y7zq5j / CT 1yc06fz）：业主写维修要求信给董事会、抄送我们；14 天没书面答复就给下一步。
create table if not exists fretgone.repair_case (
  reference text primary key,
  owner_email text not null,
  state text not null,
  sent_on date not null,
  due_on date not null,
  stage text not null default 'waiting',
  created_at timestamptz not null default now()
);
