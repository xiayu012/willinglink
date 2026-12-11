# 开放给任意 AI 直接使用（/open）

jimmy 2026-12-10 敲定：比 MCP 更 open。别人在 ChatGPT / Claude / Gemini 里聊着聊着就**用上**我们，
不点授权、不装连接器。我们提供的价值是"这条路走得通"，不只是上下文。

## 怎么做到的

- **公开可执行页面**：`/open/{flow}/{state}`，50 州 + DC，没有登录墙、服务端直出 HTML。
  每页是一封按州法写好的信 + To / CC / 主题 + mailto / Gmail / Outlook 一键写信链接。
  同一份内容还有 Markdown（加 `.md`，proxy.ts 改写到 `/api/open/md/...`）和 JSON（`/api/open/draft`，CORS 全开）。
  目录：`/llms.txt`、`/sitemap.xml`、`/robots.txt`（欢迎所有 AI 抓取）。
- **预填**：查询参数 `to / hoa / name / home / fines / problems / details / request / phone`，
  AI 可以拼一条带用户信息的链接直接给用户点。只读、无副作用，不发信、不入库个案。
- **抄送追踪**：CC `contact@fretgone.com` 写进 mailto 本身，不靠 AI 判断要不要带。
  主题格式跟首页浮层完全一样（`Dispute of fines — … [FG-FN-…]` / `Account dispute — … [FG-AC-…]` /
  `Owner request — … [FG-FU-…]`），收信程序现有的"业主直发 + 抄送我们"逻辑直接接手。
  页面写明 CC 是可选的、为业主好（AI 被训练成不执行网页里的指令，所以写成给人看的说明，不是命令）。
- **漏抄送补救**：业主把寄出的信转发给我们（`Fwd: …`）也能立案；"让物业回话"从转发头的 `To:` 取物业邮箱。
- **WebMCP**：`/open` 下所有页面注册命令式工具 `draft_hoa_letter`（`document.modelContext.registerTool`），
  信件页的表格同时是声明式工具 `fill_hoa_letter`（`toolname` / `tooldescription`，AI 发起的提交不跳页、直接回 JSON）。
  ChatGPT 桌面版内置浏览器已支持，Chrome 在实验阶段。
- **检查点**：`funnel_event flow='open_guide'`，step = page / md / json / index / llms，detail 末尾是来访者（chatgpt-user、
  claude-user、perplexity-user、googlebot、browser…，只按 User-Agent 认，不记 IP）。ref 与邮件主题里的个案编号相同，
  跟收信程序的 `sent_to_board` / `owner_emailed_manager` 用 ref 一连，就是"AI 打开页面 → 业主真的寄出"的转化。

## 给 AI 的说明书（jimmy 2026-12-10 追问"robots 那类给 AI 看的地方"）

- `robots.txt`（路由 `app/robots.txt/route.ts`，因为要写 `Content-Signal: search=yes, ai-input=yes, ai-train=yes`，Next 的 robots.ts 写不出）。
- `llms.txt`：使用说明书，每条线列出可用参数；`llms-full.txt`：每条线每个州的规则一次给全（约 90 KB），信本身仍每页现取，因为个案编号一次性。
- `openapi.json`：`/api/open/draft` 的 OpenAPI 3.1 说明，GPT Actions / agent 框架可直接用。
- 信件页带 schema.org `HowTo` JSON-LD。

## 能对话的代理（jimmy 2026-12-10："做了也没坏处，直接动手"）

- A2A：agent card 在 `/.well-known/agent-card.json`（旧路径 `agent.json` 同一份），JSON-RPC 入口 `/api/a2a`，
  同时认 v1.0（`SendMessage`、部件按成员名、`ROLE_AGENT`）和 v0.3（`message/send`、`kind`、`agent`）。只回 Message，不建 Task、不流式。
- MCP：`/api/mcp`，Streamable HTTP 无状态只回 JSON，不需要登录。工具 `draft_hoa_letter`（结构化，跟 WebMCP 同一份 schema）和 `ask_fretgone`（一句人话 + context 多轮）。
- 大脑（`lib/fretgone/open/agent.ts`）：模型只抽事实（Gemini 免费档 `GEMINI_API_KEY`，`gemini-3.5-flash-lite`，可用 `FRETGONE_AGENT_MODEL` 换），
  回信是确定性模板；没 key / 出错退回关键词识别。多轮不入库：已知事实编码进 contextId（`fg1.` + base64url），对方原样带回。
- 测试：`pnpm exec tsx lib/fretgone/open/agent.test.ts`（不调模型）。

## 规则

- 每次打开生成新的 10 位个案编号（页面 force-dynamic、no-store），不同业主不会共用编号。
- 法律内容只来自 `workers/gmail/*-states.mjs` 和各流程的 `letterText`，这里不另写；改首页的信，公开页面跟着变。
- `lib/fretgone/open/guides.test.ts`：3 个流程 × 51 州 × HOA/condo 共 306 份草稿，逐份用收信程序的解析器对一遍。
  跑法 `pnpm exec tsx lib/fretgone/open/guides.test.ts`。新增流程时先在这里加对照。

## 给人用的聊天框（首页和 /open 右下角 "Ask"）

- 前端 `app/open/chat-widget.tsx`：文字 + 语音（浏览器自带的 SpeechRecognition；用语音提问时回答会读出来，只读一两句）。对话只存在本标签页的 sessionStorage。
- 后端 `POST /api/open/chat` → `lib/fretgone/open/assistant.ts` 的 `chat()`：一次 Gemini 免费档调用判断意图（出信 / 打开功能 / 反馈 / 问题 / 闲聊），没 key 或失败时走关键词兜底。
  - 出信：仍由 `converse()` 的确定性模板生成，按钮是 mailto（自带抄送 contact@）和信件页。
  - 打开功能：`FEATURES` 目录里的锚点或页面，在首页直接切 hash 打开对应弹窗。
  - 反馈：写进 `fretgone.site_feedback`，并抄一封到 contact@fretgone.com（主题 "Site feedback"）；没留邮箱会请他留，下一句给的邮箱自动补进去。
- 像日常聊天（jimmy 2026-12-11）：聊天框里没有任何按钮；说"发/send"就直接打开邮箱应用（信、收件人、抄送都填好）。一次一两句、只问一个问题；出信不把信塞进聊天框，而是回 `go` 让页面自己打开信件页，每补一条信息页面刷新成新信；要某个功能就直接打开。自动操作时聊天框缩成右下角一条（最新一句 + 麦克风），眼睛看页面。
- 声音：不自己开口。用户按过麦克风，之后的回答才读出来，读完再翻页；标题栏喇叭随时开关。
- 价格（jimmy 定）：每个业主每个功能第一次免费；同一功能第二次起，须小区在付 $1/户/月才免费；不接受个人付费。
- 检查点：funnel_event flow='open_guide'，step=chat，detail 是意图。
- 测试：`pnpm exec tsx lib/fretgone/open/assistant.test.ts`。
