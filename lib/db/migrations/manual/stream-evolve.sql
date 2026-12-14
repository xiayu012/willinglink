-- willinglink.com 信息流的进化闭环（2026-12-14）。写入见 lib/stream/evolve/store.ts。
-- 作品 = 基因（工厂原始输入，原样存）；判断 = 一个人刷过一张时留下的全部信号。
create schema if not exists stream;

create table if not exists stream.artifact (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  factory text not null,
  genome jsonb not null,
  -- 父母作品（进化组从谁繁殖来）；对照组为空
  parents uuid[] not null default '{}',
  -- 为谁生产的（浏览器编号）
  owner text not null,
  -- evolved = 从 owner 自己留下的基因繁殖；control = 随机对照
  arm text not null check (arm in ('evolved', 'control'))
);
create index if not exists artifact_owner_created on stream.artifact (owner, created_at desc);

create table if not exists stream.judgment (
  id bigserial primary key,
  created_at timestamptz not null default now(),
  visitor text not null,
  artifact_id uuid not null references stream.artifact (id) on delete cascade,
  dwell_ms integer not null,
  velocity real not null default 0,
  liked boolean not null default false,
  saved boolean not null default false,
  shared boolean not null default false,
  revisited boolean not null default false
);
create index if not exists judgment_visitor_created on stream.judgment (visitor, created_at desc);
