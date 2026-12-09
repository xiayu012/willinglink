# FretGone：董事会定期财务审查（邮件附件）

董事会把法定审查材料（PDF/CSV/XLSX，最多 5 个）作为附件发到 contact@fretgone.com，主题或正文写明 monthly/quarterly review（或 5500、116.31083）。Gmail poller（`workers/gmail/board-review.mjs`）逐项对照本州清单，单独回一封邮件给发件人。

- 加州 Civ. Code 5500：每月 (a)-(f) 六项；内华达 NRS 116.31083(7)：至少每季度六项（2026-12-08 核对原文）。
- 措辞（jimmy 2026-12-08）：不"要求"材料，只说可以接受、愿意帮着看；回复先列已审查的文件。六项齐全才平实说已完成该期审查；缺项只说乐意再看；其它州不作合规结论。
- 识别是确定性关键词，不调模型；开了 `FRETGONE_FINANCIAL_ANALYSIS_ENABLED` 时顺带附上算术/重复条目提示。
- 不直连银行（jimmy 2026-12-08：用户心理和费用原因放弃 Teller/Plaid）。
- 表 `fretgone.board_review`（迁移已应用到生产）；发送状态未知时不自动重发。poller 需重启才会启用。

## 后台联系人与推荐（jimmy 2026-12-08）

- 审查功能不放网页。表 `fretgone.hoa_contact` 记邮箱、州、是否董事：董事会会议名单（董事）、修改章程的董事会邮箱（带州，不标董事）、发审查材料的人（董事，州能认出就记）。
- 时机：董事会会议的银行文件生成后，给每位董事发一次推荐（终身一次，可退订 `/api/fretgone/unsubscribe`）。
- CAN-SPAM 要求邮寄地址：未设置 `FRETGONE_POSTAL_ADDRESS` 时只记录不发信。
