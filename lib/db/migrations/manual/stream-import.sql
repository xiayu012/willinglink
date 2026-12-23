-- 批量出图网页（老板 2026-12-23）：每一批的记录、每条提示词的指纹（防重复、记筛查结果）、几个可调的设置。
-- 只新增，不改别的表的已有列。提示词原文不存，只存指纹。
create table if not exists stream.import_batch (
  id uuid primary key default gen_random_uuid(),
  file text not null,
  first_row int not null,
  last_row int not null,
  created_at timestamptz not null default now(),
  paused boolean not null default false
);
create table if not exists stream.import_item (
  fingerprint text primary key,
  batch_id uuid not null references stream.import_batch(id),
  -- draw：筛查通过；skip：筛查没过。报错的不记，下次再筛。
  verdict text not null,
  artifact_id uuid references stream.artifact(id),
  created_at timestamptz not null default now()
);
create index if not exists import_item_batch_idx on stream.import_item (batch_id);
create index if not exists import_item_artifact_idx on stream.import_item (artifact_id);
create table if not exists stream.setting (
  key text primary key,
  value jsonb not null,
  updated_at timestamptz not null default now()
);
-- 每单实际画了多久、排了多久、用的哪种卡：用来算真实价钱和速度
alter table stream.job add column if not exists exec_ms int;
alter table stream.job add column if not exists delay_ms int;
alter table stream.job add column if not exists gpu text;
-- 没做成的原因（人话），批量出图网页按它归类
alter table stream.job add column if not exists error text;
-- 2026-12-23 老板叫去掉“每一批”：检查结果只按指纹记，不再挂在批次上。import_batch 表留着不删，代码不再读写。
alter table stream.import_item alter column batch_id drop not null;
