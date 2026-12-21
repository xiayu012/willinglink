-- 数字、付费下载和钱包（lib/stream/credit/README.md、lib/stream/wallet/README.md）。
-- 只新增，上线前先执行：场记板和换设备合并都会用到。

-- 谁下载了哪张。一人一张只有一行，所以下载过的不会再收钱。
create table if not exists stream.download (
  visitor text not null,
  artifact_id uuid not null,
  cents integer not null check (cents >= 0),
  -- 其中从送的 1.00 里出的；剩下的是他自己钱包里的真钱
  gift_cents integer not null default 0 check (gift_cents between 0 and cents),
  -- 真钱里给创作者的
  creator_cents integer not null default 0 check (creator_cents between 0 and cents - gift_cents),
  -- 链上那一笔的编号
  tx text,
  created_at timestamptz not null default now(),
  primary key (visitor, artifact_id)
);
create index if not exists download_artifact_idx on stream.download (artifact_id) where creator_cents > 0;

-- 场记板这张收多少。空的是上线前画的，或者没画的，不算钱。
alter table stream.scene add column if not exists cents integer;
alter table stream.scene add column if not exists gift_cents integer;
-- 他签好的付款单，画成了才送出去；送出去以后记下编号
alter table stream.scene add column if not exists pay jsonb;
alter table stream.scene add column if not exists tx text;

-- 他的钱包。只有地址和公钥，钥匙在他自己手里。
--   face：刷脸开的，钱放在这里
--   pocket：这台设备浏览器里的小钥匙，只能花他刷脸答应的额度；没刷过脸的创作者先用它收钱
create table if not exists stream.wallet (
  address text primary key,
  visitor text not null,
  kind text not null check (kind in ('face', 'pocket')),
  public_key text not null,
  -- face：是哪一把通行密钥
  credential text,
  -- pocket：他刷脸答应的额度和签字
  allow jsonb,
  allow_signature text,
  -- pocket：额度已经登记到链上，可以花了
  ready_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists wallet_visitor_idx on stream.wallet (visitor, kind, created_at desc);
