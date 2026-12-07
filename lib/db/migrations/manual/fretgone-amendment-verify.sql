-- 修改章程：发起人邮箱验证（仅新增列）。验证前不给董事会发信。
begin;
alter table fretgone.amendment_campaign add column if not exists verify_hash text;
alter table fretgone.amendment_campaign add column if not exists verified_at timestamptz;
commit;
