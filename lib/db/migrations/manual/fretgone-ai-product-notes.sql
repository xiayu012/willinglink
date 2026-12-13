-- 2026-12-13 AI 自己读代码写的"产品现在怎么运转"。
create table if not exists fretgone.ai_product_notes (
  id bigserial primary key,
  sha text not null,
  notes text not null,
  created_at timestamptz not null default now()
);
