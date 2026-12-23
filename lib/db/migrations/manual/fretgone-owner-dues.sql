-- 业主一起定每月会费（2026-12-23）。只新增一张表：征询（owner_survey）里是会费的那几件，多记一行。
-- data: { by: 'owner' | 'board', name, state, kind: 'hoa' | 'condo', now, weights?: { 户: 份额 }, vote?: 接着走法定那一步的 special_assessment.ref }
create table if not exists fretgone.owner_dues (
  ref text primary key references fretgone.owner_survey (ref) on delete cascade,
  data jsonb not null,
  created_at timestamptz not null default now()
);
