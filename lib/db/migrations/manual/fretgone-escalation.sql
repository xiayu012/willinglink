-- 升级接力（2026-12-17）：业主发出的信抄送 contact@，主题带 [FG-ES-xxxxxx]；14 天没回音，我们给业主发一封写好的第二封。
-- stage: waiting（等对方回音到 follow_due）→ reminded（已发提醒）；业主回 DONE 随时 closed。
-- 只存业主自己发出的那封信的正文（他抄送给我们的），不存董事会的回信。
create table if not exists fretgone.escalation_case (
  reference text primary key,
  owner_email text not null,
  recipients text[] not null default '{}',
  subject text not null default '',
  letter text not null,
  stage text not null default 'waiting' check (stage in ('waiting', 'reminded', 'closed')),
  sent_on date not null,
  follow_due date not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists escalation_case_clock on fretgone.escalation_case (stage, follow_due);
