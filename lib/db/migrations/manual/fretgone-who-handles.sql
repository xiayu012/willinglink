-- 各方各认各的事（2026-12-23）。只新增表。流程见 workers/gmail/who-handles.mjs 开头。
-- stage: draft（发起人还没点发出）→ open（各方在答）→ follow（有几行没人认，再给七天）→ final（还没人认，记录交给发起人）
--        agreed = 每行都有人认；closed = 全办完；cancelled = 发起人撤回
create table if not exists fretgone.who_case (
  ref text primary key,
  place text not null,                       -- 哪里：地址、哪一户、哪个小区
  background text not null default '',
  stage text not null default 'draft' check (stage in ('draft', 'open', 'follow', 'final', 'agreed', 'closed', 'cancelled')),
  reply_at timestamptz not null,
  follow_at timestamptz,
  tz text not null,
  sent_at timestamptz,
  marks text[] not null default '{}',
  test boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists who_case_stage on fretgone.who_case (stage);

create table if not exists fretgone.who_person (
  id text primary key,
  ref text not null references fretgone.who_case (ref) on delete cascade,
  part text not null,                        -- 他是谁：the leasing company、the association、the owner upstairs
  name text,
  email text not null,
  starter boolean not null default false,
  added_by text,                             -- 被哪一方加进来的；发起人列的是空
  active boolean not null default true,
  created_at timestamptz not null default clock_timestamp()
);
create index if not exists who_person_ref on fretgone.who_person (ref);

create table if not exists fretgone.who_item (
  id text primary key,
  ref text not null references fretgone.who_case (ref) on delete cascade,
  n integer not null,
  text text not null,
  suggest text,                              -- 发起人觉得该谁办（who_person.id）；说不准就空着
  done_at timestamptz,
  done_by text
);
create index if not exists who_item_ref on fretgone.who_item (ref);

create table if not exists fretgone.who_answer (
  ref text not null references fretgone.who_case (ref) on delete cascade,
  item_id text not null references fretgone.who_item (id) on delete cascade,
  person_id text not null references fretgone.who_person (id) on delete cascade,
  mine boolean not null,
  note text not null default '',             -- 不归我：原因，必填；我来办：怎么办，可空
  by_date date,                              -- 我来办：哪天前
  at timestamptz not null default now(),
  primary key (item_id, person_id),
  check (mine = (by_date is not null))
);
create index if not exists who_answer_ref on fretgone.who_answer (ref);

create table if not exists fretgone.who_mail (
  id bigserial primary key,
  ref text not null references fretgone.who_case (ref) on delete cascade,
  person_id text references fretgone.who_person (id) on delete cascade,
  email text not null,
  subject text not null,
  body text not null,
  sender text,                               -- 收件箱里显示的发件人名字；空就是 FretGone（只有发给发起人的）
  status text not null default 'queued' check (status in ('queued', 'sending', 'sent', 'unsure', 'failed')),
  at timestamptz not null default now()
);
create index if not exists who_mail_queue on fretgone.who_mail (status, id);
create index if not exists who_mail_ref on fretgone.who_mail (ref);
