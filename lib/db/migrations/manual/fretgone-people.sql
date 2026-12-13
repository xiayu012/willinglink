-- 认出真实用户（2026-12-13）。规则在 workers/gmail/people.mjs。仅新增。
alter table fretgone.visit add column if not exists vid text;
alter table fretgone.funnel_event add column if not exists vid text;
create index if not exists visit_vid on fretgone.visit (vid);
-- 我们自己：IP / 邮箱 / 电话 / 浏览器编号。值只在库里，不进仓库。
create table if not exists fretgone.team_key (
  kind text not null,
  value text not null,
  note text,
  created_at timestamptz not null default now(),
  primary key (kind, value)
);
create table if not exists fretgone.person_told (
  person text not null,
  day date not null,
  created_at timestamptz not null default now(),
  primary key (person, day)
);
-- 私密页面的口令（库里生成一次）。
create table if not exists fretgone.people_token (id int primary key check (id = 1), token text not null);
insert into fretgone.people_token (id, token) values (1, replace(gen_random_uuid()::text, '-', '')) on conflict (id) do nothing;
