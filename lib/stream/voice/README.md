# voice：场记板的语音转文字

跟 ChatGPT 同款（老板 2026-12-21）：说完再转成字，放进输入框，人改好了自己点发送。ChatGPT 的说明：<https://help.openai.com/en/articles/12168547>。

1. 浏览器录音（`app/stream/voice.tsx`），最长两分钟，✓ 说完，✕ 不要了。
2. 发到 `/api/stream/voice`，交给 `openai/gpt-transcribe`，走 Vercel AI Gateway，每分钟 $0.0045。不用告诉它是哪国话。
3. **录音不存，文字也不存**，只记几秒（`stream.voice`），用来算上限：每人每天 20 分钟，同一个网络 1 小时，全站 10 小时。

想要边说边出字，可以换 `openai/gpt-live-transcribe`（每分钟 $0.017，要一直连着）。ChatGPT 的听写不是那样的，所以没用。
`STREAM_VOICE_MODEL` 可以换模型。
