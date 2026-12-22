-- 从别的链搬回 Polygon 的钱：烧掉以后、Polygon 上发出来之前记在这里，没收完的下次接着收。
create table if not exists stream.bridge (
  tx text primary key,
  visitor text not null,
  address text not null,
  chain_id int not null,
  units numeric not null,
  state text not null default 'burned',
  created_at timestamptz not null default now()
);
create index if not exists bridge_pending on stream.bridge (visitor) where state = 'burned';
