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
-- 这次下载的网络（服务器从请求 IP 算，打乱过），同一个网络一天最多两个身份
alter table stream.promo add column if not exists net text;
create index if not exists promo_net on stream.promo (net, created_at);
-- 信息流真推过（markServed）才是 true；点赞时补记的那种是 false，不算“推给过他”
alter table stream.served add column if not exists fed boolean not null default false;
-- 每一单签好的付款只能用一次（同一个号码），防止一张签字买好几张图
create table if not exists stream.spent (
  sender text not null,
  nonce text not null,
  created_at timestamptz not null default now(),
  primary key (sender, nonce)
);
