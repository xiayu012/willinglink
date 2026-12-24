-- 事情发生时记一条（2026-12-24）。只新增表。写入口见 workers/gmail/note-event.mjs。
create table if not exists fretgone.case_event (
  id bigserial primary key,
  event text not null,                       -- reply_received（对方回信）、follow_due（到期）、photos_added（照片记录添了照片）
  ref text not null,                         -- 案号
  at timestamptz not null default now(),
  facts jsonb not null default '{}',
  conversation text                          -- 属于哪段对话；现在两边还没接上，留空
);
create index if not exists case_event_ref on fretgone.case_event (ref, id);
