-- 2026-12-13：修理公司一天没回 YES 时催一次。
alter table fretgone.call_consent add column if not exists reminded_at timestamptz;
