-- 老板的 ComfyUI 工作流（API 格式）和它的说明：哪里放提示词、种子、尺寸图，哪些节点不跑。只新增表。
-- 工作流不进仓库，只存在这里（lib/stream/comfy）。
create table if not exists stream.comfy_workflow (
  name text primary key,
  api jsonb not null,
  recipe jsonb not null,
  updated_at timestamptz not null default now()
);
