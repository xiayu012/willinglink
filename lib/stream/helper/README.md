# helper：右下角的客服机器人

老板 2026-12-22：一个入口办所有事，办事型，快、短、办完就走。图标是戴耳机麦克风的机器人头（`app/stream/helper.tsx`），在右边那一列最下面。点开能打字，也能说话（跟场记板同一套语音转文字）。

能做的（`index.ts` 里的工具）：
- `note`：意见、愿望、抱怨、办不到的事，原样记进 `stream.helper`（kind = 'note'），给老板看
- `my_pictures`、`set_public`：看自己用场记板做的图，公开或收回
- `my_money`：只对看得到价钱的人（`STREAM_PAY`）：还剩多少、最近花在哪

还不能删图：它会建议收回，并把愿望记下来。
上限：每人每天 40 句，全站每天 3000 句（一句大约 0.1 美分）。只记“说过一句”，不记内容；意见才记内容。
模型 `openai/gpt-6-luna`，走 AI Gateway；`STREAM_HELPER_MODEL` 可换。
看意见：`select created_at, visitor, text from stream.helper where kind = 'note' order by created_at desc`。
