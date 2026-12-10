-- 同意改成回邮件（2026-12-10 jimmy："拿电子邮件的回复当作同意证据"）：证据 = 那封回信。
alter table fretgone.call_consent add column if not exists method text;
alter table fretgone.call_consent add column if not exists evidence_message_id text;
alter table fretgone.call_consent add column if not exists evidence_from text;
alter table fretgone.call_consent add column if not exists evidence_text text;
