-- 协会处理一位违规业主，从通知走到底（2026-12-23）。只新增表，不动已有的表。
-- stage: draft（董事还没点头）→ noticed（通知已发，整改期内）→ hearing（听证已通知）→ heard（票够了，决定待发）
--        → decided（决定已送达）→ settled / demand → closed（任何时候可结案）
create table if not exists fretgone.violation_case (
  ref text primary key,
  state text not null,
  kind text not null check (kind in ('hoa', 'condo')),
  hoa_name text,
  owner_name text,
  owner_address text,
  data jsonb not null default '{}',           -- 规则、看到了什么、决定、和解条件等
  stage text not null default 'draft',
  cure_due text,                              -- YYYY-MM-DD
  marks text[] not null default '{}',         -- 时钟已经提醒过的事，每件只发一次
  test boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists violation_case_open on fretgone.violation_case (stage, updated_at);

-- 一人一条链接（编号加签名，见 workers/gmail/violation-link.mjs）
create table if not exists fretgone.violation_person (
  id text primary key,
  ref text not null references fretgone.violation_case (ref) on delete cascade,
  role text not null check (role in ('board', 'owner', 'neighbor', 'decider')),
  name text,
  email text,
  active boolean not null default true,
  created_at timestamptz not null default now()
);
create index if not exists violation_person_ref on fretgone.violation_person (ref);

create table if not exists fretgone.violation_event (
  id bigserial primary key,
  ref text not null references fretgone.violation_case (ref) on delete cascade,
  person_id text,
  kind text not null,
  text text not null,
  shared boolean not null default false,      -- true：业主也看得到
  at timestamptz not null default now()
);
create index if not exists violation_event_ref on fretgone.violation_event (ref, at);

-- 照片原件存这里，只经过要口令的接口给有权看的人；不进公开存储
create table if not exists fretgone.violation_photo (
  id text primary key,
  ref text not null references fretgone.violation_case (ref) on delete cascade,
  person_id text not null,
  role text not null,
  purpose text not null check (purpose in ('evidence', 'fixed', 'review')),
  bytes bytea not null,
  mime text not null,
  sha256 text not null,
  width integer not null,
  height integer not null,
  note text,
  shared boolean not null default false,
  reading jsonb,                              -- 我们的 AI 助手看照片的结果：只说看得见什么
  at timestamptz not null default now()
);
create index if not exists violation_photo_ref on fretgone.violation_photo (ref, at);

-- 给业主的信：草稿，董事点头够数才发
create table if not exists fretgone.violation_outbox (
  id text primary key,
  ref text not null references fretgone.violation_case (ref) on delete cascade,
  kind text not null,
  meta jsonb not null default '{}',
  edited text,
  edited_on text,
  needs integer not null default 1,
  approved text[] not null default '{}',
  status text not null default 'draft' check (status in ('draft', 'sending', 'sent', 'unsure', 'dropped')),
  subject text,
  body text,
  sent_at timestamptz,
  mailed_on text,
  tracking text,
  created_at timestamptz not null default now()
);
create index if not exists violation_outbox_ref on fretgone.violation_outbox (ref, created_at);

create table if not exists fretgone.violation_hearing (
  id text primary key,
  ref text not null references fretgone.violation_case (ref) on delete cascade,
  at timestamptz not null,
  tz text not null,
  when_text text not null,
  meet_url text,
  phone text,
  amount numeric,
  per text,
  statement text,
  owner_came boolean not null default false,
  status text not null default 'draft' check (status in ('draft', 'set', 'done', 'dropped')),
  created_at timestamptz not null default now()
);
create index if not exists violation_hearing_ref on fretgone.violation_hearing (ref, at);

create table if not exists fretgone.violation_vote (
  hearing_id text not null references fretgone.violation_hearing (id) on delete cascade,
  person_id text not null,
  name text not null,
  found boolean not null,
  fine boolean not null default false,
  at timestamptz not null default now(),
  primary key (hearing_id, person_id)
);

create table if not exists fretgone.violation_money (
  id bigserial primary key,
  ref text not null references fretgone.violation_case (ref) on delete cascade,
  on_date text not null,
  kind text not null check (kind in ('payment', 'credit')),
  amount numeric not null check (amount > 0),
  note text,
  by_person text,
  at timestamptz not null default now()
);
create index if not exists violation_money_ref on fretgone.violation_money (ref);
