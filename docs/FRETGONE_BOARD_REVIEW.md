# FretGone：董事会定期财务审查（邮件附件）

董事会把法定审查材料（PDF/CSV/XLSX，最多 5 个）作为附件发到 contact@fretgone.com，主题或正文写明 monthly/quarterly review（或 5500、116.31083）。Gmail poller（`workers/gmail/board-review.mjs`）逐项对照本州清单，单独回一封邮件给发件人。

- 加州 Civ. Code 5500：每月 (a)-(f) 六项；内华达 NRS 116.31083(7)：至少每季度六项（2026-12-08 核对原文）。
- 六项齐全：平实陈述董事会已拿到满足该审查要求的材料。缺项：列出缺哪些。其它州：不作合规结论。
- 识别是确定性关键词，不调模型；开了 `FRETGONE_FINANCIAL_ANALYSIS_ENABLED` 时顺带附上算术/重复条目提示。
- 不直连银行（jimmy 2026-12-08：用户心理和费用原因放弃 Teller/Plaid）。
- 表 `fretgone.board_review`（迁移已应用到生产）；发送状态未知时不自动重发。poller 需重启才会启用。
