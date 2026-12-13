# Reddit 案例 → 功能（2026-12-10）

来源：`github.com/xiayu012/A` 的 `willinglink-research/`（ChatGPT 定时任务每 6 小时写入），
本轮读了 `reports/2026-12-10/0203.md`、`0223.md` 和 4 个案例观察（共约 20 个帖子）。
原则：一个帖子不一定对应一个新功能；已有功能能接住的就不重复做。

## 做成了功能的

| 新功能 | 接住的帖子 | 为什么是这个形状 |
|---|---|---|
| **业主联名请愿召开特别会议**（`workers/gmail/special-meeting.mjs`，首页 "Call a special meeting"） | 1yfxr9i OH 罢免董事；1yfhhh3 PA 联名反对 20% 涨费；1ygw56j / 1yggtlb TX 开发商控制的董事会下周要表决强制宽带合同；1yfvutb SC 想换物业 / 换董事会；1yejsic RI 董事会和物业都不回信；1ybuq7r TN 会议时间开不了、法定人数凑不齐；1y9tnfx 砍树案评论里"按章程由业主请求召开会议""联名请愿" | 这些帖子诉求不同，但落地的那一步是同一件事：凑够法定比例的业主，逼董事会开业主会议。我们是信息节点：签名按房屋去重、邻居邮箱只留在我们这里、发起人只拿到姓名和房号；够数自动出请愿书，SENT 后按州法期限追。 |
| **纠正 HOA 账户**（`workers/gmail/account-dispute.mjs`，首页 "Fix my HOA account"） | 1ybuq7r TN 特别摊派被记进月费、再收滞纳金、威胁留置权；1yfyqbh IL 车碰门禁，董事会要表决收 ~$7k、没给发票证据；1yfb38u TX 小额年费欠到 ~$7k 催收想谈分期 | 现有"罚款异议"只管罚款。这几个是账户本身：要明细账、按法定顺序入账、退滞纳金、赔偿扣款先给证据和申辩、要分期。 |
| **自管董事会紧急维修值班**（`workers/gmail/emergency-repair.mjs`，首页 "Emergency repairs without a manager"） | 1ygf1r7 MD 50 户自管公寓：卸任会长以前一个人接所有紧急电话，新董事都不肯待命，在讨论批准工人名单、金额上限、轮值 | 典型的协调问题：谁有权批、批多少、没人接怎么办、留下记录。董事会邮件过半数批准方案；报修同时发全体董事，第一个 TAKE 的接手；30 分钟没人接就提醒并（若允许）把批准的工人给业主；每单结案全体董事收到记录。 |

## 没有单独做的

- 1yelvwq CA 邻居停车、1yggf2k IL 4 户公寓月费取整、1ygct10 IL 门禁方案：调研里就标了弱案例，没有真实的协调卡点。
- 1ygt6ic NJ 前会长反复挑战选举：要的是"律师费和选举透明的说明"，现有的财务记录请求 / 讨论 HOA 开支能接住。
- 1yh3mqs FL 13 项违规卡住过户：产权公司在处理，暂无协调需求。
- 1ygl50e WA 涨费 + 漏水：只有摘要，没确认集体行动；涨费 / 预算这类以后可以走联名请愿。
- 1y9tnfx 砍树：业主要的是"授权砍树的会议纪要" → 现有财务/记录请求；改会议时间 → 联名请愿。

## 法律数字的来源

只写核对过条文的数字；没核对的州不编，邮件里写"按你们章程"，并让发起人从章程里抄比例。
- 特别会议：CA Corp. Code 7510(e)/7511(c)（5%，20 天内发通知，不发则签名业主可自行发）；FL 720.306(3)（10%）；AZ 33-1804(B)、33-1248(B)（25%）；NV NRS 116.3108（10%）；CO 38-33.3-308（20%）；NC 47F-3-108（10%）、47C-3-108（20%）；WV 36B-3-108（20%）。统一法条文都允许章程写更低比例。
- 账户：CA Civ. Code 5655、5658、5665、5855；TX Prop. Code 209.0062、209.0063、209.0064；CO 38-33.3-316.3；FL 720.3085(3)(b)、718.116(3)。

## 第二轮：用同一批案例丰富已有功能（jimmy 2026-12-10：先试着帮博主达到目的，路上发现的东西用来丰富已有功能）

| 已有功能 | 加了什么 | 来自哪个帖子 |
|---|---|---|
| HOA financial records（记录请求） | 多一个「你要什么」选择：财务记录 / 某份合同（价格、期限、怎么退出、董事或开发商有没有利益关系）/ 某个决定的会议纪要和投票 / 某笔扣款背后的发票和证据。同一条州法记录权，草稿点名那一份；合同和纪要的主题改成 "HOA Records Request"，不触发财务分析。 | TX 强制宽带合同、SC 物业合同、砍树案要授权纪要、IL $7k 扣款要发票 |
| Call a special meeting（联名请愿） | 要决定的事跟预算 / 涨费有关时，附上本州的「否决预算」工具：CT 47-261e、NC 47F-3-103(c) / 47C-3-103(c)（全体过半数反对即不成立、无需法定人数）、NH 356-B:40-c（三分之二）、IL 605/18(a)(8) / 160/1-45（超过上年 115% 时 20% 业主 14 天内请愿，30 天内开会）。涉及开发商时附 TX 209.00591(c)（75% 地块售出后 120 天内三分之一董事须由业主选出）。首页浮层也显示。 | PA 涨费 20% 联名、WA 涨费、TN 摊派、IL 案例；TX 开发商控制的董事会 |

## 第三轮（深挖，资料库当时没有新批次）

- 联名请愿：逐州核对条文，把有法定比例的州从 7 个补到 17 个：CT 47-250（20%，15 天不通知业主可自行通知）、DE 81-308、VT 27A 3-108、WA RCW 64.90.445(1)(b)(i)（20%，30 天）、MN 515B.3-108（20%，章程可另定）；只核对到公寓法的：IL 605/18、RI 34-36.1-3.08、TX 82.108（20%）、MO 448.3-108（20%，1983-09-28 后成立）、GA 44-3-102（15%，1990-07-01 后登记）。没核对到的州仍让发起人抄章程比例。
- 纠正账户：加 FL 720.3085「律师费前须先书面通知、给 30 天」。其余州的付款顺序、分期规定没找到可靠条文，故意不写。

## 紧急维修改成直接派给供应商（2026-12-10，jimmy 纠正）

jimmy：「你干嘛想联系董事会而不是供应商呢？」原设计是报修先发给全体董事，等一位回 TAKE，再由他去找工人。漏水时这一步是浪费的。现在改成：董事会平时批一次供应商名单（工种、24 小时电话、派工邮箱）和单次上限；业主一报修，就按报修内容挑对应工种的供应商，立刻把电话回给业主，同时把派工邮件发给供应商；董事只收抄送。供应商 30 分钟没确认、或这个工种没有供应商、或费用超上限，才叫董事。
教训：设计时先问「谁能最快把事办了」，不是「谁有权批」。

## 用产品经理（设计者）视角重想整轮（2026-12-10，jimmy："我们不是在勉为其难接麻烦，我们是在设计"）

第一轮的毛病：每个功能都是"把用户的麻烦接过来，换成邮件往返"，先想"谁有权"，没先想"谁最快能办成、各方真正想要什么"。逐个重想：

### 紧急维修（已改，PR 81 + 本次）
- 业主要的：水马上停、有人上门。董事要的：不用 24 小时守电话，但钱有上限、有记录。供应商要的：活儿信息完整、不用来回问、知道授权多少。
- 设计：董事会事前一次批准供应商名单和上限 → 报修时业主立刻拿到供应商电话 → **我们的 AI 同一分钟给供应商打电话**，按 1 接单 → 没接或不接，AI 按顺序打给董事。董事只处理例外。
- 打电话的同意：AI 语音按 TCPA 算人工语音，打手机要对方事先明确同意。董事会不能替供应商同意；所以方案生效后由我们给每个供应商、董事发同意页（显示原文和号码，勾选才算），存原文、号码、时间、IP、浏览器；每通电话开头说明是 FretGone 的 AI、自动语音；按 9 / 回 STOP CALLS / 同意页可随时撤回。没同意的照旧只发邮件。总开关 FRETGONE_AI_CALLS。
- 报修链接从一长串 mailto 换成短网页 /emergency/<编号>：页面上直接点号码就能拨。

### 联名请愿（本次改了一处）
- 发起人要的：会真的开起来、董事会没法装没收到。邻居要的：签名省事、不暴露邮箱、不被董事会记恨。董事会：要一份能核对的名单。
- 改：请愿书**可以由我们投递**（回 SEND 加董事邮箱），抄送发起人，记下投递时间。州法的期限从董事会收到时起算，投递记录就是证据，比"发起人自己发、口头说 SENT"可靠。
- 下一步候选：给没有邮件群的小区一张可打印的传单（短链接 + 二维码）；会开完后收集结果。

### 纠正账户（本次没改，记下方向）
- 业主要的：账对上、罚款撤掉、不被催收吓到。物业要的：一份说清楚哪笔错了的请求，不是情绪。
- 下一步候选：业主贴账单流水 → **代码按本州的入账顺序重算**（CA 先冲会费、FL 先冲利息费用、TX 有固定顺序），信里直接写"按法定顺序应该是 X，你们记成了 Y，差额 Z"。这是计算题，交给代码不交给模型（项目里的组合计算原则）。

## 重新深挖 17 个帖子（2026-12-10，jimmy："我怀疑你那一整轮的开发都有问题，重新看看，多深入思考"）

新标准：设身处地；先问"谁最快能把事办成"、直接找干活的那一方；我们是 HOA 业主和董事会手里的工具，对外不报名字。逐个重想后改了这些：

| 帖子 | 第一轮怎么接的 | 重想之后 |
|---|---|---|
| TX 1ygw56j/1yggtlb 下周表决强制宽带合同 | 归到「召开特别会议」 | 时间只有一周，开会来不及。他们要的是**投票前**一封很多户签名的信：暂缓表决、公开价格/期限/退出条款。→ 新增**联名信**：可设「送达截止日」（投票日），提前两天提醒，我们投递并留投递记录，14 天无书面答复发跟进信。 |
| PA 1yfhhh3 联名反对涨 20% | 特别会议 | 他们已经在收签名反对预算——就是联名信。PA 没核对到否决预算的州法，不写。 |
| SC 1yfvutb 水塘没人管 | 特别会议 | 先要的是物业合同和保养时间表 → 记录请求（合同）+ 联名信；换物业/董事会才是开会。 |
| OH 1yfxr9i 罢免董事 | 特别会议 | 维持：罢免要开会投票。 |
| IL 1yfyqbh 车碰门禁要收 $7k | 账户纠错（要发票） | 真正会消失的是**监控录像**（几周就被覆盖），一月份才开会时证据已经没了。→ 赔偿扣款类的信加「立即保全录像、门禁记录、维修公司检查照片」，并提醒业主当天自己拍照量高度。 |
| TX 1yfb38u $300 年费欠到 $7k 在催收 | 账户纠错（给董事会） | 真正在收钱的是**催收公司**，信要直接给它。→ 勾选「已转给催收公司或律师」时多出第二封信：按联邦 FDCPA 15 U.S.C. §1692g(b) 要求核实（第一次催收通知后 30 天内书面异议，核实前须停止催收）；TX 附 §209.0064：没先发 45 天挂号信通知，催收费不该由业主付。 |
| WA 1ygl50e 月费 $578→$730 + 漏水 | 没做 | 华盛顿有预算认可程序：通过后 30 天内发给全体业主，14–50 天内开认可会，不需要法定人数（RCW 64.90.525）。→ 加进「反对预算」工具；否决比例 2025 年刚修法，没核对到新数字，不写数字。 |
| MD 1ygf1r7 紧急维修 | 先找董事 | 已改：直接派给供应商，董事会助理（AI）打电话 + 短信，对话式。 |
| RI 1yejsic 董事会和物业都不回 | 特别会议 | 他要的是预算、停车场完工时间、扫雪。最快的是**让物业接电话**——物业电话没语音信箱、邮件不回。→ 下一步候选：业主的「AI 催办电话」，由业主名义的自动助理在工作时间反复打物业办公室座机、留记录（打企业座机不受 TCPA 人工语音限制；先用号码类型查询，只打座机，手机号只发邮件），同时把未答复的记录用于记录请求的法定期限。还没做，需要先想清楚业主授权和费用。 |
| TN 1ybuq7r 付款记错账 + 早上 6 点施工 | 账户纠错 + 特别会议 | 账户部分维持；6 点施工最快的是直接告诉施工方（承包商）几点前不准开工——和紧急维修同一个道理，下一步候选：「直接通知承包商」的短信/邮件。 |
| 砍树 1y9tnfx | 记录请求 + 特别会议 | 防止后院那棵也被砍，最快的是**直接书面通知 HOA 和它的园林承包商**：没有书面通知前不准动我地块上的树。下一步候选（同上「直接通知承包商」）。 |
| 其余（CA 停车、IL 取整、IL 门锁、NJ 选举、FL 过户违规） | 没做 | 维持不做；FL 过户可以以后做「10 个工作日内要 estoppel 证明」。 |

## 补完重看后剩下的两项（2026-12-10）

- **直接告诉承包商**（TN 早上 6 点开工、砍树案）：首页浮层，选情况（太早 / 在我地块上干活 / 挡住车道信箱）→ 一封给施工方的短草稿，抄送物业或董事会；业主自己发，没有后台流程。
- **让物业回话**（RI 1yejsic）：业主写一句要什么 → 我们发给物业（物业回信转给业主）→ 两个工作日没回，业主的 AI 助理在物业当地工作时间（周一到周五 10–16 点）打办公室电话问"什么时候能给"，对方的话发给业主；没人接下个工作日再打一次。只打企业座机（Twilio 号码查询 line_type_intelligence 为 landline / fixedVoip / tollFree）；手机号不打（AI 语音打手机按 TCPA 要事先同意），改发跟进信给业主。电话里以"某某业主的助理"说话，不报 FretGone。

## 2026-12-11 一轮（13 个新帖子）

- **申请装充电桩**（VA 1yg0lfc：联排业主车位在公共草地对面，申请被拒、没替代方案）：新功能。业主直接写给董事会、抄送我们。信里一次答应法律允许协会要求的全部条件（持牌电工、自付安装和电费、保险证明、赔偿、拆除复原、遵守外观标准；公共区再加"不跨人行道"）。只写读过原文的州：加州 §4745（专用车位不能禁止；60 天不书面拒绝视为批准）、弗吉尼亚 §55.1-1823.1（HOA：自己地上不能禁止，公共区可以禁止）/ §55.1-1962.1（公寓）、佛州公寓 §718.113(8)。到期：加州提醒"视为批准"并给一段通知；其它州给跟进信。被拒给下一步（问清条件、联名改规则）。
- **让物业回话加抄送董事会**（CT 1yc06fz：公共门坏了物业说"会排期"但她不管排期，问还能找谁）：浮层多一个可选的"董事会邮箱"，抄送董事会。
- **调记录加"阳台检查和储备金研究"**（加州 1yhbi2n 买家贷款因缺阳台维修文件被拒、1ybchd4 卖家受贷款限制）：加州写明 Civ. Code §5551 要求的检查。

## 2026-12-12 round (reports 2026-12-11 14:23 and 20:23)

- CA 1yhtbre (sewage backing up, owner can't use water, request to let their own plumber do temporary work went unanswered): "Get a repair done" gets an urgent option. The board gets 2 days instead of 14, and the letter asks for a start date and who will do the work, plus a yes or no on a temporary fix at the association's cost.
- NH 1yeku0a (association lost a lawsuit and never told owners): new records request option, "Lawsuits the association is part of", covering the complaint, any judgment or settlement, the lawyer's engagement letter and the legal invoices. It asks for the non-privileged pages and a list of what was withheld. Also removed the last [brackets] from the contract, minutes and invoice requests.
- GA 1yhduq8 (attorney collection kept growing after payments): the account dispute's collection item now asks for a written payoff statement with every attorney fee listed, and confirmation that paying it ends the collection.
- CT 1yiep3k (siding crew damaged a bedroom wall), TX 1ygv245, MD 1ygpo71, NY co-op 1yi22qe and its history: covered by existing features (property damage, joint letter, emergency plan, records). Nothing new built.

## 2026-12-12 02:23 batch

- CA 1yis3kx (reserves at 16% of what's needed; the annual financial report came late and its figures don't add up; the board keeps saying no special assessment is planned): new records request option, "Reserve study and the records behind the financial report". It asks for the full reserve study and funding plan (Civil Code §5560), the financial report exactly as the accountant issued it, 12 months of bank statements and reconciliations, and three years of minutes and votes on reserves, dues and assessments.
- VA 1yc2lpe (buyer finds a dormant HOA with 1970s covenants): nothing built. The buyer has to check the recorded covenants with the county or the title company first, and no association is responding to send a letter to.

## 2026-12-12 08:23 批次
- CA 1yisdi7（水电费几个月后才发现，账户在物业手里）和 CA 1yiqdo3（50 户，物业人员一换再换）：记录索取浮层加两项「董事会 → 物业经理」的现成请求（账单与超量提醒；未结事项清单），不需要选州。
- WA 1yin463（储备金要向业主解释）、IL 1yid88j（短租使用费数额）、1yhtke3（买房人问协会没回音）：现有功能或超出范围，未做新东西。

## 2026-12-12 14:23 批次
- NJ 1yh5ybf（滞纳金被律师提起止赎）：「Fix my HOA account」加「收到法院文书」：先提示法院答辩期限（NJ 35 天），董事会信和催收信要求对账、结清后撤案和撤 lis pendens。
- CA 1yirqz1（开发商掌控期的社交活动只限部分人）：现有「Discuss an HOA expense」可用，未改。
- CA 1yelvwq（邻居停红区、找邻居还是找 HOA）：现有 IDR / 书面请求可用，未改。

## 2026-12-12 20:23 批次
- FL 1yhxt4w（想把违章的董事会拿下）：新功能「Remove your HOA board members」（FL/AZ/NV/CA 罢免条文、邻居邀请、打印签字表）。
- 1yiwxvr（董事长被要求随时待命）：紧急维修的业主须知改成「在这里上报，不要打给董事」。
- CA 1yhxcc0（董事会取消线上会议）：现有「Get neighbors to sign」可用，未改。
- 1m71qcf、17gpfgd（历史背景帖），未改。

## 2026-12-13 02:23 批次
- RI 1yejsic（预算看不到、工程停着、不回信）：「Reject your HOA's budget」加罗德岛公寓的预算批准表决。
- MD 1ygf1r7（50 户自管公寓，新会长不愿随时待命）：现有紧急维修功能对口，未改功能；修了首页卡片和一封回信里过时的「花费上限」。
- SC 1yjdksy（董事要不要在非官方群里回答）：现有「Get your manager to answer」走书面渠道，未改。
- AZ 1yatovg（物业经理没经董事会开罚单）：现有罚款异议与罢免功能可用，未改。
