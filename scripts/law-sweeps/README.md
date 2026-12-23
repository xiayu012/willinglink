# 法条扫描流程（56 辖区）

运行：`sh scripts/law-sweeps/run_topic.sh <主题...>`。需要环境变量 `AI_GATEWAY_API_KEY`（模型网关，按量付费；返回 402 就停，不要重试）和能访问外网。
条文原文缓存在仓库根的 `.lawdb/`（不进仓库，可用 `LAW_DB` 指到别处）；缺的会自动联网下载。PDF 需要 `pdftotext`，浏览器步骤用 `CHROME_PATH`（云端默认 /opt/pw-browsers/chromium）。
机器扛不住时调小 `extract.mjs` / `audit.mjs` 里的并发数 24；几个主题不要在小机器上同时开。

# 法条摘句工具（2026-12-20，老板：死代码自动触发兜底搜索，记录来源，整章下载到本地）
node extract.mjs <主题> [州,州,...] [--fallback]
- 主题：foreclosure / receiver / records_penalty / fine_hearing / deemed_approval（在 TOPICS 里加新主题：kw 是找窗口的正则，ask 是要摘什么）。
- 流程：本地库（lawdb/hopb、official、official2、web/<州>/）按关键词取窗口 → 每辖区一次 Luna → 程序检验摘句逐字存在于原文，对不上的丢掉 → out/<主题>.json。
- --fallback：对“没摘到句子”的辖区自动联网（perplexity/sonar）：本地完全没有该州条文就问“公寓法、协会法、非营利法的整章网址”，有条文但没命中就问主题本身；把答案里的网址（官方站优先，justia/findlaw/paclii/casetext 有人机验证不碰）下载成文本存进 lawdb/web/<州>/，文件头记来源网址、日期、怎么找到的；每次都写 lawdb/web/_log.jsonl（问了什么、试了哪些网址、成功或失败原因、花费）；然后对新文件重新摘句。
- 看结果：python digest.py <主题> '<关键词正则>' <每州条数>

## 一键流程（2026-12-21，老板：重复的手工步骤要写成代码）
sh run_topic.sh <主题...>   例：sh run_topic.sh foreclosure receiver
= 摘句 + 自动兜底（每个辖区三种问法；抓取依次试 fetch、无头 Edge 浏览器、网页档案馆旧版；Justia/人机验证页不碰）+ 分类 + 重写 workers/gmail/law-sweeps/ 里该主题那个文件（56 辖区记录，一个主题一个文件） + 跑 law-sweeps 测试。
主题的标题、“有”的判据在 topics.json。之后只需要：在工作区建分支、git commit、PR、合并。要加新主题：在 extract.mjs 的 TOPICS 和 topics.json 各加一项。

## 速度（2026-12-21 实测）
四个主题 56 辖区整套重跑 76 秒（原先 8~9 分钟）。靠：out/cache 摘句缓存（提示词不变就不调模型）、兜底 24 路并发、每辖区联网总时限 45 秒、同一辖区的搜索和下载并行、7 天内查过的辖区不重复联网、抓到页面就不再试网页档案馆。全新主题首次会慢些。

## 自动对账（2026-12-21）
run_topic.sh 在摘句和兜底之后自动跑 node audit.mjs <主题>：对每个没摘到句子的辖区，用联网搜索模型独立反问“这州有没有这条法”。回答 YES 且给出条号的记为存疑（out/<主题>.audit.json），make_sweeps.py 把它写成 blocked（存疑），不许记 none。另一条规则：联网兜底没存下任何页面的辖区也不许记 none。

联网兜底只给缺整章的辖区：run_topic.sh 先跑 node chapters.mjs，按文件名和开头判断每个辖区的公寓法、协会法、非营利法人法整章（≥3 万字）在不在本地，写 out/chapters.json。三部都在的辖区摘句没摘到也不再联网搜（漏摘由对账和核对兜住）。

对账之后自动跑 node verify.mjs <主题>（精度这一步）：存疑的辖区按对账点名的条号在本地条文里找到那一条（本地没有就下载对账给的网址），只把那一条附近的原文交给 Luna 摘原句，程序核对逐字存在、命中 has、是讲规则的句子（目录行和文件头不算）。读到原句 = confirmed，记“有”；其余（包括读了条文本身也没摘到的 refuted）照旧存疑：一次没摘到不能证明没有。考题：exam.yes 里本地有那一条的辖区必须读出原句，同一段删掉答案句后必须读不出。结果在 out/<主题>.verify.json。
注意：跑之前若返回 402 就停，不要重试。

## 写“有”就带原句（2026-12-23）
make_sweeps.py 把摘到的条文原句写进记录的 quote，日期写当天。从 2026-12-24 起，写“有”而没有 quote 的记录测试不过。重跑旧主题时，这次没摘到、只靠旧记录撑着的“有”带上当时的 checked 日期，看得出不是这次读的。

## 自检与自查清单（2026-12-21）
run_topic.sh 最后跑 selftest.py：每个出过的漏洞一条检查（对账反驳过的不许记 none；兜底没存下页面的不许记 none；blocked 要 3 个网址），并打印自查清单（每主题有/没有/读不到、对账反驳数、一直失败的来源）。任何一条不过就退出码非零，我这一轮就不算跑完。

## 在 GitHub 上跑（2026-12-21，jimmy 电脑内存扛不住后搬到云端）
手动触发 Actions 里的 “Law sweep”（.github/workflows/law-sweep.yml）：topics 填主题（空格分隔）；states 填了就只对这几个辖区试摘句。
法条库和上一轮结果加密存在分支 lawdb-data（lawdb.tar.gz.enc、out.tar.gz.enc，vault.py），跑完自动加密推回，连同重写后的 law-sweeps/ 文件夹和 run.log。仓库公开而库里有第三方网站整页，所以绝不放明文。
密钥用仓库 Secrets 里的 AI_GATEWAY_API_KEY（解密私钥也由它推导）。云端会话要往库里加东西：python vault.py seal $(cat PUBKEY) 明文包 加密包，再推回分支；要读完整库就用项目资料库 lawdb-cloud/ 里的副本。把结果合进 main：从 lawdb-data 取 law-sweeps/ 里这次扫的主题那几个文件，开 PR。

## 花钱规矩（2026-12-21，全部经 paid.mjs 走 scripts/paid-batch.mjs，开工自动执行）
那天七个主题整批重跑，联网搜索 2722 次花光网关余额，网站 AI 跟着停摆。从这个现象定的通用规则（见仓库根 CLAUDE.md）：
1. 先考后跑：摘句（Luna）、联网兜底搜索、对账（sonar）三批各有考题，题目在 topics.json 的 exam（yes = 读过原文确有、值是条号；no = 确无；Atlantis 是虚构辖区，当“必须答没有”的对照）。摘句另自动加一道反例：第一个“确有”辖区的摘录删掉命中本主题的句子，必须答没有。考题错就停，先改问法。
2. 问过不再问：每个回答一到手就存进 out/paid（随 out 加密存回 lawdb-data）；问法和材料没变直接用旧答案，中途停了重跑只补没做的。没有“全部重来”的开关，要重问用 REDO=州名,州名 点名。
3. 先估后花：按考题实价估全量并打印。2026-12-21 jimmy 去掉所有上限和余额底线（“花光了就自动停下来”）：默认不限，想限某次扫描就填 workflow 的 max_usd；网关 401/402 全停。
4. 主题依次跑，不并行（并行时每批都以为有整份上限）。
5. 只跑部分辖区时结果并进原文件，不覆盖其他辖区。
