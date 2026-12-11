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
- 不做 A2A agent card：那是声明有一个能对话的代理，我们没有。

## 规则

- 每次打开生成新的 10 位个案编号（页面 force-dynamic、no-store），不同业主不会共用编号。
- 法律内容只来自 `workers/gmail/*-states.mjs` 和各流程的 `letterText`，这里不另写；改首页的信，公开页面跟着变。
- `lib/fretgone/open/guides.test.ts`：3 个流程 × 51 州 × HOA/condo 共 306 份草稿，逐份用收信程序的解析器对一遍。
  跑法 `pnpm exec tsx lib/fretgone/open/guides.test.ts`。新增流程时先在这里加对照。
