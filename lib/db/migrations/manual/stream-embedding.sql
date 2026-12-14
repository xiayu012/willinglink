-- 信息流：每张画好的图的特征向量（CLIP，512 维，已归一）。学「他喜欢的方向」和算预测准确率用。只新增表。
create table if not exists stream.embedding (
  artifact_id uuid primary key references stream.artifact(id),
  vec real[] not null,
  created_at timestamptz not null default now()
);
