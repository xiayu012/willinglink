-- 推荐并排试：这一批是哪种挑法挑的。record = 多看了生产记录，base = 原来的，空 = 没在试。只加一列。
alter table stream.served add column if not exists ranker text;
