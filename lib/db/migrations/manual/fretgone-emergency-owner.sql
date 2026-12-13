-- 2026-12-13 jimmy：报修只认熟面孔。业主名单（董事开通时给）和"请该单元的人确认"。
create table if not exists fretgone.emergency_owner (
  reference text not null references fretgone.emergency_plan (reference) on delete cascade,
  contact text not null,       -- 小写邮箱，或 +1 开头的手机号
  unit text,
  name text,
  primary key (reference, contact)
);
create table if not exists fretgone.emergency_verify (
  id bigserial primary key,
  reference text not null references fretgone.emergency_plan (reference) on delete cascade,
  unit text not null,
  reporter text not null,
  text text not null,
  contacts text[] not null,
  confirmed_by text,
  confirmed_at timestamptz,
  created_at timestamptz not null default now()
);
