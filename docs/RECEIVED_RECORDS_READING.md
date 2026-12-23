# 收回来的材料先替用户读一遍

代码：`workers/gmail/received-records.mjs`（认信、对照、写信）、`workers/gmail/read-document.mjs`（逐页读文件）。

## 做什么

业主用我们写的信要过文件，对方回信带了附件（或本人把回信转给 contact@），我们给**本人**发一封：
哪几样没到、哪几样只到一部分、哪几样看着到了（文件名、页码、原文），先看哪几处，哪里没读到或没读清，以及一封只要缺的那几样的催件信（本人自己发）。

- 认是哪次索取：标题编号 `[FG-ES|PR|FU|CR-…]` → 同一条邮件线 → 收发人刚好只对得上一件。对得上两件就不猜。
- 要了什么：从原信的清单里取。点了文件名的逐项对照；“怎么算的”“哪天开会”这类问话列出来请他自己找。
- 是不是到了：只看文件名和每页开头几行，正文里顺口提到的不算。只有名字对得上的会说明。
- 银行对账单会数月份：要 12 个月只到 2 个月，算“只到一部分”。

## 限制（`READING`，jimmy 2026-12-23 定）

一封信最多读 5 个文件、40 页扫描件（有文字的页不算）；文件最大 25 MB。能读 PDF、Excel、CSV、Word（docx）、文本、JPEG/PNG/WebP/GIF。
iPhone 的 HEIC、zip、老 Word 和网盘链接不打开，信里照实说并告诉他怎么办。

## 模型

- 扫描页和照片：`read-files.mjs` 的抄写，和用户自己传照片同一个模型、同一段提示词。
- 账目：`financial-records.mjs` 的核对提示词，没有改；每条发现必须逐字引到原文，否则丢掉。
- 其他文件（合同、纪要、命令）：同一个文件里的 `DOCUMENT_PROMPT`（jimmy 2026-12-23 批，改字要再问他），最多 5 处，同样必须逐字引到原文。代码挑的句子照旧，和模型挑到同一句时只留模型那条。

花费记在 `fretgone.ai_spend`，purpose 为 `received_records`（只含扫描页的抄写）。

## 上线

先在生产库执行 `lib/db/migrations/manual/fretgone-received-records.sql`（只新增三张表）。没有表或没有 `AI_GATEWAY_API_KEY` 时这一步自动关掉，收信照常。
原件一直在邮箱里；库里只存文件名、摘出的短句和页码。
原来的 `financial_records_*` 三张表不再写入，留作历史。

测试：`node workers/gmail/received-records.test.mjs`；`cd workers/gmail && npm install && node read-document.test.mjs`。
