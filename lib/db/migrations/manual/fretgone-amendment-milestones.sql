-- 修改章程：支持数达到法定门槛时通知发起人，各只通知一次（仅新增列）。
begin;
alter table fretgone.amendment_campaign add column if not exists special_notified_at timestamptz;
alter table fretgone.amendment_campaign add column if not exists pass_notified_at timestamptz;
commit;
