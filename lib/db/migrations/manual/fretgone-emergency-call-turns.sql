-- AI 紧急电话改成对话（2026-12-10）：每通电话的来回记在 turns 里（[{who, text}]），既是下一轮模型的上下文，也是通话记录。不录音。
alter table fretgone.emergency_call add column if not exists turns jsonb not null default '[]'::jsonb;
