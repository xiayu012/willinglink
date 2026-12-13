-- 2026-12-13：邮件渠道上的 AI 看过哪封。上线前的旧信都算看过。
alter table fretgone.intake_message add column if not exists ai_checked_at timestamptz;
update fretgone.intake_message set ai_checked_at = now() where ai_checked_at is null;
