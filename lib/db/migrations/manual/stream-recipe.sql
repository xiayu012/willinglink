-- willinglink.com 信息流：从「繁殖」改成「料账 + 组合生产 + 公共池」（2026-12-14）。
-- 在 stream-evolve.sql 之后执行。只加列、加表，旧数据不删。写入见 lib/stream/recipe/store.ts。

-- 作品是用谁的判断价值造出来的（随机对照为空）。有 maker 的作品就摆在公共池里。
alter table stream.artifact add column if not exists maker text;
-- 作品怎么来的：mine = 用 maker 的料账组合生产；control = 随机；evolved = 旧的繁殖版本。
alter table stream.artifact drop constraint if exists artifact_arm_check;
alter table stream.artifact add constraint artifact_arm_check
  check (arm in ('evolved', 'control', 'mine'));
create index if not exists artifact_pool on stream.artifact (factory, created_at desc)
  where maker is not null;

-- 给谁看过哪张、以哪种身份：mine = 用他自己的料账造的；pool = 别人造的、从池子里给他；control = 随机对照。
-- 同一张作品对造它的人是 mine，对别人是 pool。判断只接受真给他看过的作品。
create table if not exists stream.served (
  visitor text not null,
  artifact_id uuid not null references stream.artifact (id) on delete cascade,
  arm text not null check (arm in ('mine', 'pool', 'control')),
  created_at timestamptz not null default now(),
  primary key (visitor, artifact_id)
);

-- 旧数据补进来：旧的繁殖作品算他自己的（mine），也进公共池（上线测试用的 robot- 访客除外，不进池子）。
insert into stream.served (visitor, artifact_id, arm, created_at)
select owner, id, case when arm = 'evolved' then 'mine' else 'control' end, created_at
from stream.artifact
on conflict do nothing;
update stream.artifact set maker = owner
where arm = 'evolved' and maker is null and owner not like 'robot-%';
