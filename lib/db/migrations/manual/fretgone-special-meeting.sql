-- 业主联名请愿召开特别会议（2026-12-10）：每个请愿一行，签名单独一张表。
-- stage: collecting（在收签名）→ waiting（发起人回 SENT，等董事会到 board_due）→ followup_sent（到期没开会，已发下一步）
--        任何时候回 MEETING 日期 → meeting → 前一天发清单 → reminded；发起人回 DONE → closed。
-- 邻居的邮箱只存在 special_meeting_signature 里，从不出现在发给发起人或董事会的信里。
create table if not exists fretgone.special_meeting_petition (
  reference text primary key,
  organizer_email text not null,
  organizer_name text,
  state text not null,
  kind text not null check (kind in ('hoa', 'condo')),
  community text,
  homes integer,
  items text[] not null default '{}',
  bylaws_pct real,
  stage text not null default 'collecting',
  notified_at timestamptz,
  board_sent_on date,
  board_due date,
  meeting_on date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists special_meeting_petition_clock on fretgone.special_meeting_petition (stage, board_due, meeting_on);

create table if not exists fretgone.special_meeting_signature (
  reference text not null references fretgone.special_meeting_petition (reference) on delete cascade,
  email text not null,
  name text not null,
  home text not null,
  home_key text not null,
  signed_at timestamptz not null default now(),
  primary key (reference, email)
);
