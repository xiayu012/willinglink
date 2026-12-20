-- 私密图删除申请（TAKE IT DOWN Act）。只新增表，上线前先执行。
create table if not exists stream.takedown (
  -- 给申请人的编号
  code text primary key,
  -- 认得出是哪张才有；认不出的要人去找
  artifact_id uuid,
  details text not null,
  name text not null,
  email text not null,
  -- me 本人；agent 替本人申请
  relation text not null,
  created_at timestamptz not null default now(),
  -- 最晚什么时候要删掉
  due_at timestamptz not null default now() + interval '48 hours',
  -- 什么时候撤下的；空的就是还没撤
  hidden_at timestamptz,
  -- 老板处理完了（认不出是哪张的那些才需要手动点）
  closed_at timestamptz
);
create index if not exists takedown_open_idx on stream.takedown (due_at) where hidden_at is null and closed_at is null;
