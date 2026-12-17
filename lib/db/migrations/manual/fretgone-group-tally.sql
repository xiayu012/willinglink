-- 大家一起（2026-12-17）：业主邀请邻居，邀请信抄送 contact@，主题带 [FG-GA-xxxxxxxx]；邻居“回复全部”，我们按回复计数，
-- 7 天后把统计发给发起的业主。邻居的回复只给发起人看（他本来就收到了这些回复）。
-- reply.answer: yes / no / info（要更多信息）/ other；note 只存回复的前 200 个字符。
create table if not exists fretgone.group_case (
  reference text primary key,
  organizer_email text not null,
  subject text not null default '',
  invited text[] not null default '{}',
  stage text not null default 'open' check (stage in ('open', 'closed')),
  count_due date not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists group_case_clock on fretgone.group_case (stage, count_due);
create table if not exists fretgone.group_reply (
  reference text not null references fretgone.group_case(reference) on delete cascade,
  from_email text not null,
  answer text not null check (answer in ('yes', 'no', 'info', 'other')),
  note text not null default '',
  received_at timestamptz not null default now(),
  primary key (reference, from_email)
);
