-- 征询的选项可以放图、可以选多个（2026-12-23）。只新增表。合并前先跑：读回答的那句会查 owner_survey_also。
create table if not exists fretgone.owner_survey_picture (
  id text primary key,                       -- 写在 owner_survey.options[].pic 里
  ref text not null references fretgone.owner_survey (ref) on delete cascade,
  bytes bytea not null,
  mime text not null,
  at timestamptz not null default now()
);
create index if not exists owner_survey_picture_ref on fretgone.owner_survey_picture (ref);

-- 可以选多个时，第一个仍记在 owner_survey_answer.choice，其余的在这里；一户一个选项最多一行
create table if not exists fretgone.owner_survey_also (
  ref text not null,
  home text not null,
  choice integer not null check (choice > 0),
  primary key (ref, home, choice),
  foreign key (ref, home) references fretgone.owner_survey_answer (ref, home) on delete cascade
);
