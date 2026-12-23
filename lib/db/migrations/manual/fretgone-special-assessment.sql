-- 特别摊派：通知每户、按户计票、缴款日、收款和提醒（2026-12-23）。只新增表，不动已有的表。
-- stage: draft（董事还没点头）→ voting（通知已发，等会议和票）→ levied（缴款通知已发，在收钱）/ failed（没通过）→ closed
create table if not exists fretgone.special_assessment (
  ref text primary key,
  state text not null,
  kind text not null check (kind in ('hoa', 'condo')),
  hoa_name text,
  data jsonb not null default '{}',           -- 工程、总额、文件怎么说、会议、结果、付款计划
  stage text not null default 'draft',
  marks text[] not null default '{}',         -- 时钟已经提醒过的事，每件只发一次
  test boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists special_assessment_open on fretgone.special_assessment (stage, updated_at);

-- 一人一条链接（编号加签名，见 workers/gmail/special-assessment-link.mjs）。home 相同的几位业主算一户。
create table if not exists fretgone.special_assessment_person (
  id text primary key,
  ref text not null references fretgone.special_assessment (ref) on delete cascade,
  role text not null check (role in ('board', 'owner')),
  name text,
  email text,
  unit text,
  home text,
  weight numeric not null default 1,
  active boolean not null default true,
  created_at timestamptz not null default now()
);
create index if not exists special_assessment_person_ref on fretgone.special_assessment_person (ref);

-- 每户最多一行。counted=false 只是打算，不算票。
create table if not exists fretgone.special_assessment_vote (
  ref text not null references fretgone.special_assessment (ref) on delete cascade,
  home text not null,
  yes boolean not null,
  counted boolean not null default false,
  method text not null check (method in ('online', 'paper', 'meeting', 'plan')),
  signed_name text,
  by_person text,
  at timestamptz not null default now(),
  primary key (ref, home)
);

-- 给业主的信：正文全体一样，董事点头够数才寄；每户自己的几行在 special_assessment_mail 里
create table if not exists fretgone.special_assessment_letter (
  id text primary key,
  ref text not null references fretgone.special_assessment (ref) on delete cascade,
  kind text not null,
  meta jsonb not null default '{}',
  edited text,
  needs integer not null default 1,
  approved text[] not null default '{}',
  status text not null default 'draft' check (status in ('draft', 'sent', 'dropped')),
  sent_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists special_assessment_letter_ref on fretgone.special_assessment_letter (ref, created_at);

-- 每位业主收到的那一份，也是“什么时候通知过谁”的记录。没有邮箱的是 paper，由董事会打印寄出。
create table if not exists fretgone.special_assessment_mail (
  id bigserial primary key,
  ref text not null references fretgone.special_assessment (ref) on delete cascade,
  letter_id text not null references fretgone.special_assessment_letter (id) on delete cascade,
  person_id text not null,
  email text,
  subject text not null,
  body text not null,
  status text not null check (status in ('queued', 'sending', 'sent', 'unsure', 'failed', 'paper')),
  at timestamptz not null default now(),
  unique (letter_id, person_id)
);
create index if not exists special_assessment_mail_queue on fretgone.special_assessment_mail (status, id);
create index if not exists special_assessment_mail_ref on fretgone.special_assessment_mail (ref);

create table if not exists fretgone.special_assessment_money (
  id bigserial primary key,
  ref text not null references fretgone.special_assessment (ref) on delete cascade,
  home text not null,
  on_date text not null,
  amount numeric not null check (amount <> 0),
  note text,
  by_person text,
  at timestamptz not null default now()
);
create index if not exists special_assessment_money_ref on fretgone.special_assessment_money (ref);

create table if not exists fretgone.special_assessment_event (
  id bigserial primary key,
  ref text not null references fretgone.special_assessment (ref) on delete cascade,
  person_id text,
  kind text not null,
  text text not null,
  at timestamptz not null default now()
);
create index if not exists special_assessment_event_ref on fretgone.special_assessment_event (ref, at);
