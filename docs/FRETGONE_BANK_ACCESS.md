# FretGone：取回银行权限

董事会从物业手里取回协会银行账户的签字与查看权限。

- 首页按钮打开浮层（`#bank-access-preview`），**没有表格**（jimmy 2026-12-08 取消），点一下直接生成通用文件，名字等全部留空手写。
- 生成四份：封面清单（要带的章程/成立文件/EIN/证件，各银行要求不同）、董事会决议（新签字人、只读网银、撤销物业权限）、会议记录、秘书证明。
- 分享 `/bank-access/<key>` 给其他董事，每人输入姓名确认（确认会议记录准确，不是会外投票，见加州 4910）。下载 PDF 时最后一页列出确认。
- 不分州：只写大多数银行常见要的材料，州法提醒已删（最小必要，jimmy 2026-12-08）。
- 不发邮件，不联系银行，AI 不参与。
- 代码：`lib/fretgone/bank-access/`，接口 `app/api/fretgone/bank-access/`，表 `lib/db/migrations/manual/fretgone-bank-access.sql`（已建在生产库）。
- 自测：`pnpm fretgone:bank-access-selftest`。

## AI 秘书线上会议（2026-12-08 起，首页浮层默认入口）

- 浮层只问：董事邮箱（发起人第一行）、会议时间（≥4 天后，按加州 4920 最严通知期统一）。发起人邮件确认后才联系其他董事。
- 会议链接：用 Meet REST API 建会（meetings.space.created）。令牌失效时打开 `https://fretgone.com/api/fretgone/google/meet-auth` 用 contact@ 重新授权，回调存进表 `fretgone.google_token`（优先于旧的 `GOOGLE_MEET_REFRESH_TOKEN`）；都不可用时退回 Jitsi。
- 通知邮件写明入会方式、技术支持联系、电话入会、议程和会上可以怎么说（加州 4926 线上会议条件）。不录音；每位董事在个人页面（`/board-meeting/m/<token>`）会议时段内（开会前 10 分钟到后 3 小时）记名表决 = 点名表决。
- 过半数董事赞成即通过；物业"保留（听董事会安排）/撤销"按赞成票多数，平局保留。愿意当秘书的第一位董事签字后自动生成填好名字的银行文件 PDF。
- 代码 `lib/fretgone/board-meeting/`，表 `board_meeting` / `board_meeting_member`，自测 `pnpm fretgone:board-meeting-selftest`。
- 每场会议一个只读页面 `/board-meeting/s/<view_key>`（谁回了信、投票、结果、下一步），链接放在会议通知和开会邮件里，所有操作仍靠回信。会后 30 天 gmail-poller 看门狗把整场会议（成员、银行文件记录、检查点）连同页面一起删除。
- 电话主持人：建会时保存 Meet 拨入号码和 PIN（meet_phone/meet_pin）。到开会时间 gmail-poller 调 `/api/fretgone/board-meeting/voice/start`，用 Twilio 拨进 Meet 电话、自动按 PIN；`voice/step` 用固定流程开场、点名、请人提议附议、逐个口头表决（复述确认），票写进同一张成员表，通过后由 poller 补发结果和秘书确认邮件。不录音。需要 Vercel 环境变量 TWILIO_ACCOUNT_SID、TWILIO_AUTH_TOKEN（验签和步骤签名）、TWILIO_VOICE_FROM（能打电话的 Twilio 号码），可选 TWILIO_API_KEY_SID/SECRET。
