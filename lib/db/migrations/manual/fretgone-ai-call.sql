-- 一回合里每次叫模型、叫工具的记录（2026-12-28 jimmy 同意）：递进去什么、出来什么、多久、多少钱。
-- 写入口 lib/fretgone/brain/call-log.ts，只看用 scripts/show-turn.mjs。里面有访客写的话，留 30 天，写新的时候顺手删旧的。只新增表。
create table if not exists fretgone.ai_call (
  id bigserial primary key,
  at timestamptz not null,                       -- 这一步开始的时间
  cid text not null,                             -- 对话编号；没答成又没有编号的是 none-…
  turn int not null,
  step int not null,
  kind text not null,                            -- model 或 tool
  name text not null,                            -- 模型名或工具名
  why text,                                      -- 为了什么；在某个工具里叫的就是那个工具名
  fixed text,                                    -- 说明书和工具说明的编号，原文在 ai_call_text
  input text,
  output text,
  ms int,
  usd numeric,                                   -- 空：接口没说多少钱
  error text,                                    -- 空：成了
  test boolean not null default false            -- 我们自己的测试
);
create index if not exists ai_call_turn on fretgone.ai_call (cid, turn, step);
create index if not exists ai_call_at on fretgone.ai_call (at);

-- 每次都一样的说明书和工具说明，一份只存一遍。30 天没人用就删。
create table if not exists fretgone.ai_call_text (
  hash text primary key,
  body text not null,
  seen_at timestamptz not null default now()
);
