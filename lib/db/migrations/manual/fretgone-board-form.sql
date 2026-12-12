-- 2026-12-12 董事点链接填表（app/board/[token]）。
alter table fretgone.emergency_plan_director add column if not exists form_token text;
create unique index if not exists emergency_plan_director_form_token on fretgone.emergency_plan_director (form_token);
create table if not exists fretgone.emergency_board_form (
  id bigserial primary key,
  token text not null,
  vendors text[] not null default '{}',
  phone text,
  vote text check (vote in ('approve', 'no')),
  created_at timestamptz not null default now(),
  processed_at timestamptz
);
