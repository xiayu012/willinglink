# FretGone：取回银行权限（/bank-access）

董事会从物业手里取回协会银行账户的签字与查看权限。

- 首页入口 → `/bank-access`，点按钮弹出表格，**全部选填**；没填的在文书里留下划线手写。
- 生成四份：封面清单（要带的章程/成立文件/EIN/证件，各银行要求不同）、董事会决议（新签字人、只读网银、撤销物业权限）、会议记录、秘书证明。
- 分享 `/bank-access/<key>` 给其他董事，每人输入姓名确认（确认会议记录准确，不是会外投票，见加州 4910）。下载 PDF 时最后一页列出确认。
- 全美 50 州 + DC 通用；只有加州写了核对过的法条提醒（4910、4920、5380 物业代持账户、5510 储备金两人签、5500 每月审查），其它州只提醒按章程开会，不编法条。
- 不发邮件，不联系银行，AI 不参与。
- 代码：`lib/fretgone/bank-access/`，接口 `app/api/fretgone/bank-access/`，表 `lib/db/migrations/manual/fretgone-bank-access.sql`（已建在生产库）。
- 自测：`pnpm fretgone:bank-access-selftest`。
