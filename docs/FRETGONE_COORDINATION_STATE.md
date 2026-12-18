# FretGone: 协调功能现状（2026-12-17 起，给后来的会话看）

这份文件只记“代码里看不出来的”：为什么这样做、开关在哪、上线要做什么、已经踩过的坑。功能本身的细节看各自的模块和测试。

## 产品思路（jimmy 原话要点）
- 业主、董事会、物业都是用户。我们做协调：一件具体的事，把相关的人拉进同一条邮件线一起办（“Zoom 是大家一起开会，我们是大家一起做具体的事”，做法学 IDR/ADR：邮件抄送我们，带编号）。
- AI 是写草稿的人，不是替人发信的人：发信的永远是业主（或董事）自己，从自己的邮箱发。我们抄送自己，只记录、提醒、统计。
- 新增法条只引读过原文的（CA Civil 4920/4925/4950/4910、5550/5300、5115/5105/5125/5145 等，见 `workers/gmail/law-notes.mjs`）；没读过的州不引条文，只问同样的问题。

## 一件事 = 一个编号 + 一条邮件线
邮件主题里的标签就是编号：
- `[FG-ES-xxxxxxxx]` 升级接力（`workers/gmail/escalation.mjs`）：业主发给董事会等人的信抄送 contact@；我们记下，14 天没解决就给业主一封写好的第二封。线上任何人“回复全部”，我们只通知业主一声，提醒不自动停；业主回 DONE 才停，回 REOPEN 重开。
- `[FG-GA-xxxxxxxx]` 邀请计数（`workers/gmail/group-tally.mjs`）：业主邀请邻居，邻居回复全部，7 天后把总数和各人回答发给发起人；邀请是“联署”时，统计里带可贴进联名信的签名栏。民调（问全体业主一个问题）也走这条。
- 事项页 `/matter/<编号>.<签名>`（`lib/fretgone/matter.ts`、`app/matter/[key]`）：参与者从确认邮件里的链接进去，看线上所有人和整条线的来信（去掉引用和签名），可以写意见；意见以邮件发给线上已有的人（不能填别的收件人），记在 `fretgone.matter_comment`。链接签名是 HMAC（`FRETGONE_MATTER_SECRET`，没设就用 Gmail 客户端密钥，都没有就不生成链接）。

## 开关和上线步骤
| 开关 | 作用 | 现状 |
|---|---|---|
| `FRETGONE_ESCALATION=1` | 聊天和页面的信抄送 contact@ 并带 FG-ES 标签 | 已开 |
| `FRETGONE_GROUP_TALLY=1`、`NEXT_PUBLIC_FRETGONE_GROUP_TALLY=1` | 邀请邻居的信带 FG-GA 标签并说明计数 | 已开 |
| `FRETGONE_AGENT_MODEL`、`FRETGONE_AGENT_FALLBACK_MODEL` | 聊天/写信模型和备用（默认 gemini-3.5-flash-lite、gemini-3.1-flash-lite） | 默认 |

新表（手动迁移，已在线上 Neon main 应用）：`escalation_case`、`group_case`、`group_reply`、`matter_comment`（`lib/db/migrations/manual/`）。Gmail 收信程序是 Vercel Daemon `gmail-poller`，随每次 main 部署；`Dockerfile` 要 COPY 每个新模块（有测试守着）。

## 已经踩过的坑
- 浏览器端组件（如 `app/webmail-links.tsx`）不能直接或间接 import 带 `node:crypto` 的模块，否则 webpack 构建失败、生产停在旧版本（2026-12-17 PR 446 发生过）。标签函数单独放在 `workers/gmail/thread-tags.mjs`。本机 `next build` 会段错误，构建问题只能靠 Vercel 看。
- 聊天里表单字段不能叫 `to`：form-chat 把 `to` 当收件人邮箱用（owners-together 的收件人类别叫 `audience`）。
- Gemini：备用模型 `gemini-2.5-flash-lite` 已下线（404）、`gemini-flash-latest` 在这把钥匙下也是 404；以 Google 模型页列的稳定 id 为准。调用统一走 `lib/fretgone/open/gemini-call.ts`（重试一次、再换备用，首次最多等 14 秒）。
- 聊天的路由顺序：`fallbackThink` 里更具体的规则要放在 `facts.flow` 返回之前，否则被罚款线抢走。
- 董事/经理口吻（“I am the treasurer…”）不走业主表单，走自由写信；给全体业主的通知没有回复期限、不带升级接力。
- 我的线上抽检话会被记进 `intake_item`（待办反馈），不是真实需求；每日监听里编号 360–378 附近那批就是。

## 每日监听
`node D:/tmp/hoa-monitor/daily.cjs`（只读）：访客分类、真人、待办反馈、来信的真人（排除系统邮件和测试邮箱）、点了我们邮件里链接的人（按 `?c=` 编号对上国家和设备）、步骤、AI 余额和花费。判断真实用户只用 `workers/gmail/people.mjs` 的 `loadPeople`。

## 还没做 / 待 jimmy 决定
- 事项页上“邀请新的人”（从页面给新邮箱发邀请）：涉及对外发信给陌生人，没做。
- 应聘者怎么找到职位的：日志里没有来源，要在职位页加来源参数才能抓。
- 线上测试数据（qa000005–qa000007 事项和一条意见）还在库里，都是测试邮箱的。
