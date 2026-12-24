-- 送达层（2026-12-24 jimmy：回了话才算送达）。只新增表。流程见 workers/gmail/outbox.mjs 开头。
-- 键和对话记录（lib/fretgone/brain/plate.ts）一样：web:<浏览器号>、email:<小写地址>、sms:<+1 号码>。
create table if not exists fretgone.outbox (
  id bigserial primary key,
  person_key text not null,
  subject text,                                  -- 只有邮件用；空着就用固定标题
  body text not null,                            -- 要说的话
  event text not null default '',                -- 来由事件
  status text not null default 'waiting' check (status in ('waiting', 'sent', 'replied', 'failed')),
  tried text[] not null default '{}',            -- 走过的渠道（键），按先后
  sent_at timestamptz[] not null default '{}',   -- 每次发出时间，和 tried 一一对应
  attempts int not null default 0,
  replied_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists outbox_open on fretgone.outbox (status) where status in ('waiting', 'sent');
-- 同一件事对同一个人只记一条（写的一方用 on conflict do nothing）。
create unique index if not exists outbox_once on fretgone.outbox (person_key, event) where event <> '';

-- 同一个人的两个键，只收有凭证的。a、b 按字符串排序，小的放 a。
create table if not exists fretgone.binding (
  a text not null,
  b text not null,
  proof text not null,                           -- signed_email、own_number、case_mail
  at timestamptz not null default now(),
  primary key (a, b),
  check (a < b)
);
create index if not exists binding_b on fretgone.binding (b);
