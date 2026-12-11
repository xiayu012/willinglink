-- 2026-12-11 jimmy：修理公司（或董事）同意接收紧急电话时，抄送发起的业主，附同意原文。owner_told_at 防重复。
alter table fretgone.call_consent add column if not exists owner_told_at timestamptz;
-- 上线前已有的同意不补发。
update fretgone.call_consent set owner_told_at = coalesce(granted_at, now()) where owner_told_at is null and granted_at is not null;
