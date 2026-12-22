-- 用送的钱下载时，公司替下载的人付给作者的那 $0.10（老板 2026-12-22：当推广）。
-- 钱从递单子的那个账户出（promoAddress），老板往里充多少，最多就亏多少。
create table if not exists stream.promo (
  visitor text not null,
  artifact_id uuid not null,
  maker text not null,
  address text not null,
  cents int not null,
  tx text,
  created_at timestamptz not null default now(),
  primary key (visitor, artifact_id)
);
create index if not exists promo_maker_day on stream.promo (maker, created_at);
create index if not exists promo_day on stream.promo (created_at);
