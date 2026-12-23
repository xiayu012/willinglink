-- 董事会向全体业主征求意见（2026-12-23）。只新增表。
-- stage: draft（董事还没点发出）→ open（各户在答）→ closed（结果已给董事会）；cancelled = 董事撤回
create table if not exists fretgone.owner_survey (
  ref text primary key,
  hoa_name text not null,
  question text not null,
  background text not null default '',
  options jsonb not null,                    -- [{ text, cost, per }]，按顺序编号 1..n；0 永远是“都不选”
  stage text not null default 'draft' check (stage in ('draft', 'open', 'closed', 'cancelled')),
  close_at timestamptz not null,
  close_text text not null,
  tz text not null,
  sent_at timestamptz,
  closed_at timestamptz,
  shared_at timestamptz,                     -- 结果发给全体业主的时间
  share_note text,
  marks text[] not null default '{}',
  test boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists owner_survey_stage on fretgone.owner_survey (stage);

create table if not exists fretgone.owner_survey_person (
  id text primary key,
  ref text not null references fretgone.owner_survey (ref) on delete cascade,
  role text not null check (role in ('board', 'owner')),
  name text,
  email text,
  unit text,
  home text,                                 -- 同一户的几位业主 home 相同，合起来算一份回答
  starter boolean not null default false,
  active boolean not null default true,
  created_at timestamptz not null default clock_timestamp() -- 同一个事务里也一条比一条晚：页面按名单原来的先后排
);
create index if not exists owner_survey_person_ref on fretgone.owner_survey_person (ref);

-- 一户一行：同一户后答的盖掉先答的
create table if not exists fretgone.owner_survey_answer (
  ref text not null references fretgone.owner_survey (ref) on delete cascade,
  home text not null,
  choice integer not null check (choice >= 0),
  comment text not null default '',
  person_id text not null references fretgone.owner_survey_person (id) on delete cascade,
  by_board boolean not null default false,   -- 董事替当面或电话答的那户记的
  at timestamptz not null default now(),
  primary key (ref, home)
);

create table if not exists fretgone.owner_survey_mail (
  id bigserial primary key,
  ref text not null references fretgone.owner_survey (ref) on delete cascade,
  person_id text references fretgone.owner_survey_person (id) on delete cascade,
  email text not null,
  subject text not null,
  body text not null,
  status text not null default 'queued' check (status in ('queued', 'sending', 'sent', 'unsure', 'failed')),
  at timestamptz not null default now()
);
create index if not exists owner_survey_mail_queue on fretgone.owner_survey_mail (status, id);
create index if not exists owner_survey_mail_ref on fretgone.owner_survey_mail (ref);
