-- 批量出图网页（老板 2026-12-23）：每一批的记录、每条提示词的指纹（防重复、记筛查结果）、几个可调的设置。
-- 只新增，不改别的表的已有列。提示词原文不存，只存指纹。
-- 每一批的记录和提示词指纹，老板 2026-12-23 撤掉了（一整份固定文件，自己按“第几到第几条”往下画）。
drop table if exists stream.import_item;
drop table if exists stream.import_batch;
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
