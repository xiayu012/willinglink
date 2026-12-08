# FretGone：取回银行权限

董事会从物业手里取回协会银行账户的签字与查看权限。

- 首页按钮打开浮层（`#bank-access-preview`），**没有表格**（jimmy 2026-12-08 取消），点一下直接生成通用文件，名字等全部留空手写。
- 生成四份：封面清单（要带的章程/成立文件/EIN/证件，各银行要求不同）、董事会决议（新签字人、只读网银、撤销物业权限）、会议记录、秘书证明。
- 分享 `/bank-access/<key>` 给其他董事，每人输入姓名确认（确认会议记录准确，不是会外投票，见加州 4910）。下载 PDF 时最后一页列出确认。
- 不分州：只写大多数银行常见要的材料，州法提醒已删（最小必要，jimmy 2026-12-08）。
- 不发邮件，不联系银行，AI 不参与。
- 代码：`lib/fretgone/bank-access/`，接口 `app/api/fretgone/bank-access/`，表 `lib/db/migrations/manual/fretgone-bank-access.sql`（已建在生产库）。
- 自测：`pnpm fretgone:bank-access-selftest`。
