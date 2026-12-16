-- 信息流通用生产记录（lib/stream/record）。只加一列，可以为空；旧作品不回填，读的时候换算。
alter table stream.artifact add column if not exists record jsonb;
