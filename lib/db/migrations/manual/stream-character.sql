-- 信息流「角色」料（2026-12-14）：角色功能之前出的提示词作品，补登记自己画出来的人物，
-- 这样他以前刷到、留下的人物也能被复用（同一个人换衣服换场景）。只加字段，不改别的。
-- 部署后再跑一次，补上部署前几分钟旧代码出的作品。
update stream.artifact
set genome = genome || jsonb_build_object(
  'character', jsonb_build_object('from', id::text, 'subject', genome->'subject'))
where factory = 'prompt-v1' and not (genome ? 'character');
