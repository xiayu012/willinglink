-- 数字和付费下载（lib/stream/credit/README.md）。只新增，上线前先执行：场记板和换设备合并都会用到。

-- 谁下载了哪张。一人一张只有一行，所以下载过的不会再收钱。
create table if not exists stream.download (
  visitor text not null,
  artifact_id uuid not null,
  cents integer not null check (cents >= 0),
  -- 其中给创作者的。用送的钱下载时是 0
  creator_cents integer not null default 0 check (creator_cents between 0 and cents),
  -- gift：送的 1.00；wallet：他自己钱包里的真钱（还没接）
  paid text not null default 'gift' check (paid in ('gift', 'wallet')),
  created_at timestamptz not null default now(),
  primary key (visitor, artifact_id)
);

-- 场记板这张收多少。空的是上线前画的，或者没画的，不算钱。
alter table stream.scene add column if not exists cents integer;
