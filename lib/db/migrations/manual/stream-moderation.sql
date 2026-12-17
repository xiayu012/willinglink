-- 举报和下架。只新增表，上线前先执行。
-- 谁举报了哪张、为什么；hid = 这一次举报当场让它下了架（算在这个人当天的名额里）。
create table if not exists stream.report (
  id bigserial primary key,
  artifact_id uuid not null,
  visitor text not null,
  reason text not null,
  hid boolean not null default false,
  created_at timestamptz not null default now(),
  unique (artifact_id, visitor)
);
create index if not exists report_visitor_idx on stream.report (visitor, created_at desc);

-- 被举报过的每一张一行。hidden_at 有值就不在公共池里。这张表不清理：它就是证据。
create table if not exists stream.moderation (
  artifact_id uuid primary key,
  reason text not null,
  -- 因为上一代被举报而一起下架的，写上一代是谁；自己被举报的是空的
  because uuid,
  hidden_at timestamptz,
  -- 老板的决定：restored 放回，removed 删除，空的是还没看
  decision text,
  decided_at timestamptz,
  -- 下架时把图从公开的地方挪到这里锁着，放回时再搬回去
  bytes bytea,
  mime text,
  -- 给法律团队留的：涉及未成年人的，什么时候报告了 NCMEC、回执编号。流程没定之前都是空的。
  ncmec_reported_at timestamptz,
  ncmec_ref text,
  created_at timestamptz not null default now()
);

-- 审核页的口令（app/stream-review/[token]），只有一行，值只放库里。
create table if not exists stream.review_token (
  id int primary key check (id = 1),
  token text not null
);
