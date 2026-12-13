-- 2026-12-13：AI 每天花费上限（jimmy 同意每天 5 美元）。
create table if not exists fretgone.ai_spend (
  id bigserial primary key,
  day text not null,
  purpose text not null,
  usd numeric not null,
  created_at timestamptz not null default now()
);
create index if not exists ai_spend_day on fretgone.ai_spend (day);
