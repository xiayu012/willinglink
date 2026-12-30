# 替身：测试和开发用自己的 Claude 用量顶替网站 AI

跑的是网站自己的代码（`app/api/open/brain` 的 POST），只有“问模型”那一下不走网关，往外写、往外寄的都被闸拦下（`gate.cjs`）。
线上真访客仍走网关；`app/**`、`lib/**`、`workers/**` 不许引这个目录（`scripts/stand-in.test.mjs` 守着）。

## 跑一回合

```bash
NODE_USE_ENV_PROXY=1 npx tsx scripts/stand-in/run.ts --text-file case.txt --out /tmp/run1 [--region IA] [--state /tmp/run0/state.json] [--law law.json] [--levers false] [--answer cli]
```

- `--region IA`：手工喂一条“网络看着像爱荷华”的线索（线上由 Vercel 的请求头给）。
- `--state`：接着上一回合存下的对话往下说。
- 网页默认走聊天那条路（`lib/fretgone/brain/chat-road.ts`），`--levers` 对它不起作用；要考卷宗那条老路，环境里加 `FRETGONE_CHAT_ROAD=0`。
- 请求跟线上访客一样：带一个随机的访客号（一段对话一个，存在 `visitor.txt`，跟着 `--state` 走）、`channel: web`、`more`（再想一下）。AI 手里的工具和线上一样多。加 `--team` 才带自己人的标记：看得到步骤、`levers` 才有用，但少一样 `hand_to_dev`。
- `--answer tools`：不问模型，只打印它手里有哪些工具。
- 结果：`reply.txt`、`more.txt`（回话之后补的那一句，访客也看得到；没补就是空的）、`state.json`、`result.json`（步骤、给了什么、问了几次模型、拦下了什么）。

## 云端从头到尾跑一帖（没有库连接串、没有网关钥匙）

在仓库根目录，依次：

```bash
pnpm install                                   # 装过就跳过
node scripts/stand-in/law-db.mjs               # 一条命令：起本机 Postgres，装全部法条和章程样本（几秒）；也可只装几州：… law-db.mjs IL FL
printf '%s\n' "把帖子正文放这里" > /tmp/case.txt
STAND_IN_HAIKU=1 NODE_USE_ENV_PROXY=1 npx tsx scripts/stand-in/run.ts --text-file /tmp/case.txt --out /tmp/run1 > /tmp/run1.log 2>&1 &
node scripts/stand-in/next.mjs /tmp/run1       # 反复跑它，按下面“云端（默认 mail）”答请求，直到打印 DONE
cat /tmp/run1/reply.txt
```

- 资料在 `/mnt/project-files`（`law-am.jsonl.gz`、`law-nz.jsonl.gz`、`samples.jsonl.gz`；换目录设 `STAND_IN_FILES`）。仓库是公开的，这些文件和里面的行都不许提交。
- 装过之后 `run.ts` 自动读本机这份（`/tmp/stand-in-pg.url`），查法条用的就是网站自己的 SQL。容器重启过就再跑一次 `law-db.mjs`。
- **云端只按词查，不按意思查**（没有向量），找到的可能比线上少，看步骤里的 `words-only`。
- `STAND_IN_HAIKU=1`：本该 Sonnet 答的请求也交给 Haiku（省，和线上差得更远）；只有看关键点那一问仍用 Sonnet。

## 谁来回答

**claude 命令行已登录的电脑**：加 `--answer cli`，全自动（claude 在空文件夹里跑、工具全关；它塞进上下文的登录邮箱关不掉，回来的字里把邮箱和从它猜出的名字换掉）。

**云端（默认 mail）**：后台起 `run.ts`，然后循环：

1. `node scripts/stand-in/next.mjs /tmp/run1`：打印待回答的 `REQUEST / MODEL / ANSWER`，跑完打印 `DONE`。
2. 每个请求起一个**新的**子代理（MODEL 是 sonnet/haiku 就用那个模型；websearch 用 sonnet），只给它这一段话：

> You are answering one raw model API request on behalf of the model it was addressed to. Read the file <REQUEST> (the whole file) with the Read tool. Follow the system message and conversation inside it exactly, as that model would. Write your answer with the Write tool to <ANSWER> in the JSON format the file asks for, and nothing else. Use no other tool. Reply with just "done".

   websearch 的请求把 “Use no other tool” 改成 “You may also use WebSearch and WebFetch”。
3. 别让回答的代理看考题说明和判词，一个代理只答一个请求。

同时跑几段对话就用几个 `--out` 目录。

## 母体：挑几个帖子重跑，跟以前并排看

一批攒下来的帖子和以前的记录，在仓库外面的文件夹里（默认 `/mnt/project-files/mother`，电脑上用 `--dir` 指别处；帖子和记录不许提交）。改了提示词想看看变成什么样，就挑几个跑。不打分、没有过关线。

```bash
npx tsx scripts/stand-in/mother.ts --list                                   # 有哪些帖子
npx tsx scripts/stand-in/mother.ts --posts abc123,def456 --tag 改了什么      # 从头跑；--posts all 全跑
npx tsx scripts/stand-in/mother.ts --posts abc123 --tag 改了什么 --from decide # 前两步照抄以前的，只真跑后面的
```

- 电脑上加 `--answer cli`（claude 订阅），查线上法条再加 `--env D:\WillingLink\.env.local`；网关钥匙不会带下去。云端默认 mail：先 `node scripts/stand-in/law-db.mjs`，把上面那条命令放后台，它打印工作目录，再反复 `node scripts/stand-in/next.mjs <工作目录>` 派子代理回答，直到 DONE。
- `--at-once 2` 同时跑几段（默认 2，8 GB 内存的电脑别调大）；`--times 3` 每个帖子跑几遍；`--turns 1` 只跑头几回合（默认接着说完）；`--against m4` 左边指定拿哪一版。
- 像积木一样拼：`--about 紧急维修,写信` 按用途挑（名单是材料里的 `groups.json`：`{"用途":{"use":[编号],"not":[编号]}}`，两样都跑，用不着它的会标出来）；`--part 2/7` 把挑中的分七份、只跑第二份：按各帖最近一次的实际秒数摊匀，没记录的按回合数估；几处要用同一个 `--tag`，分法第一处算好存在材料文件夹的 `parts/`，后开跑的照用，不重不漏；`--page 标签` 不跑，只把 `runs/` 里这个标签的记录并成一页，左边默认各帖的上一次。
- `--from point|settle|decide|do|tell`：从这一步起真跑（`point` 就是从头）。查关键点、查答案两步优先用材料里固定的照抄文件；`do`、`tell` 只有用这个工具跑出来的记录才照抄得了。凑不齐的帖子从头跑，会说一声。
- 结果在材料文件夹的 `runs/`：每帖一个 JSON，加一份并排网页（左边以前、右边这次：回话、信、动了哪些手、几秒）。网页名带份号和帖子数，撞名自动加编号。

## 排队：云端点菜，电脑自动做

电脑上起一条常驻命令（跑哪个版本就在哪个版本的目录里起）：

```bash
npx tsx scripts/stand-in/worker.ts --env D:\WillingLink\.env.local
```

`--env` 文件里要有 `POSTS_DB_URL`（研究库）；`POSTGRES_URL` 有就读线上法条（写全部吞掉）。一次一段对话，跑满 40 段或 6 小时停；在起命令的目录放 `stand-in.STOP` 也停。

云端用 Neon 连接器写研究库（项目 weathered-salad-07733453）：

```sql
insert into standin_job (post_id, says, conversation, region) values ('1cgngz1', '["Two weeks have passed. They never answered."]', 'lawn1', 'FL') returning id;
select status, result from standin_job where id = 1;
```

`post_id` 给了就先说那篇帖子的标题加正文，再依次说 `says`；同一个 `conversation` 接着上回。`result.turns[]` 每回合有回答、信、步骤、秒数、想要的招（find_lever 的话）和调过的工具。
排队跑法里 claude 自己的工具全关，所以网站 AI 的联网搜索（search_web）答“搜不了”。

## 叠到旧版代码上

```bash
git worktree add /tmp/old c9f2e532 && cp -r scripts/stand-in /tmp/old/scripts/ && ln -s "$PWD/node_modules" /tmp/old/node_modules && (cd /tmp/old && node scripts/gen-feature-index.mjs)
```

## 和线上不一样的地方

- 思考强度、思考过程：子代理调不了 effort，请求里只写着线上要的强度。
- 模型版本是子代理当时的 Sonnet/Haiku。
- 没有库连接的机器：法条和章程样本读 `law-db.mjs` 装的本机库（只按词查）；给了 `--law` 就只用它给的那些（`{"law_passage":[{state,title,url,read,body}],"sample_passage":[…]}`），按词面挑；招的向量按词面算。有 `POSTGRES_URL` 时读照常、写全部吞掉；有网关钥匙时向量照线上算（余额低于 0.20 美元不跑）。

## 闸（gate.cjs）

带着访客号，网站代码会真的写库、寄信，所以先装闸再跑，默认全拒：

- 库：只有法条、章程样本两张表的纯查询放行，而且在服务器的只读事务里跑。别的读当作空表；写不出去，回一个“办成了”的假回执。
- 网：只连库、网关和 AI 打开网页的那个网址；拦在套接字上，换哪个包都绕不开。给人发信的那一下回一个“收下了”。
- 拦下的都记在 `result.json` 的 `notes`（`refused …`），只记表名、主机名。
- 和线上不一样的：假回执不留记录，下一回合再查就是空的。所以回 YES 让它把邀请发出去、同一天的提醒改内容、`invite_person`（要先有寄出去的信）这几样走不到底；`after()` 里的记账不跑。
- 改了闸或网站的查法条 SQL，跑 `node scripts/stand-in-gate.test.mjs`；环境里给 `STAND_IN_GATE_URL`（线上库连接串）会再验一遍服务器真的拒写。
