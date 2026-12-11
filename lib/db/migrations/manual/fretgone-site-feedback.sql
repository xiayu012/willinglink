-- 网页聊天助手收到的反馈和建议（jimmy 2026-12-10）。只存用户主动说的反馈，不存对话。
create table if not exists fretgone.site_feedback (
  id bigserial primary key,
  message text not null,
  contact text,
  page text,
  created_at timestamptz not null default now()
);
create index if not exists site_feedback_created on fretgone.site_feedback (created_at desc);
