-- 流程检查点：每一步记一行，供每日巡检找出卡住/退出的环节（jimmy 2026-12-08）。仅新增表。
create table if not exists fretgone.funnel_event (
  id bigserial primary key,
  flow text not null,
  step text not null,
  ref text,
  detail text,
  created_at timestamptz not null default now()
);
create index if not exists funnel_event_flow_step_idx on fretgone.funnel_event (flow, step, created_at);
create index if not exists funnel_event_ref_idx on fretgone.funnel_event (ref);
-- 看门狗警报：收信程序每 10 分钟用纯代码检查一次，同一 (kind, ref) 只记一次。
create table if not exists fretgone.funnel_alert (
  id bigserial primary key,
  kind text not null,
  ref text not null,
  detail text,
  seen_at timestamptz,
  created_at timestamptz not null default now(),
  unique (kind, ref)
);
-- 全程邮件引导：会议邮件发送标记（仅新增列）。
alter table fretgone.board_meeting add column if not exists opened_mail_at timestamptz,
  add column if not exists result_mail_at timestamptz, add column if not exists papers_mail_at timestamptz;

-- 每场会议的只读页面口令（邮件里的链接）。会后 30 天整场会议连同页面一起删除。
alter table fretgone.board_meeting add column if not exists view_key text unique;

-- 电话主持人：Meet 拨入号码与 PIN、拨号时间与通话标识、进行到第几步。
alter table fretgone.board_meeting add column if not exists meet_phone text;
alter table fretgone.board_meeting add column if not exists meet_pin text;
alter table fretgone.board_meeting add column if not exists voice_started_at timestamptz;
alter table fretgone.board_meeting add column if not exists voice_call_sid text;
