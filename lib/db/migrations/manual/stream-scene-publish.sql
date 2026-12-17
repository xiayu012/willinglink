-- 场记板做的图：本人点“发布”的时间，空的就是只有他自己看得到。只新增一列。
-- 发布上线前先执行。收回：alter table stream.scene drop column published_at;
alter table stream.scene add column if not exists published_at timestamptz;
