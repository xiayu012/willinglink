-- 信息流：截图 / 想存图（桌面截图快捷键、在图上长按或右键）也算一种判断。
-- 老板 2026-12-14："也监听截图的动作。"
alter table stream.judgment add column if not exists captured boolean not null default false;
