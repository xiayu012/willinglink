-- 门口打听那条路用的业主评论（lib/fretgone/brain/owner-talk.ts）。从帖子库（Neon weathered-salad，post / comment）挑好搬过来的一份快照：
-- 每帖最多 6 条赞数 2 以上、40 到 900 字的评论；帖子正文只留检索词。帖子库更新后要重搬。
create table if not exists fretgone.owner_talk (
  id text primary key,
  url text not null,
  title text not null,
  year int not null,
  words tsvector not null,
  replies jsonb not null
);
create index if not exists owner_talk_words on fretgone.owner_talk using gin (words);
