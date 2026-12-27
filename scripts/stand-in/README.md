# 替身：测试和开发用自己的 Claude 用量顶替网站 AI

跑的是网站自己的代码（`app/api/open/brain` 的 POST），只有“问模型”那一下不走网关。
线上真访客仍走网关；`app/**`、`lib/**`、`workers/**` 不许引这个目录（`scripts/stand-in.test.mjs` 守着）。

## 跑一回合

```bash
NODE_USE_ENV_PROXY=1 npx tsx scripts/stand-in/run.ts --text-file case.txt --out /tmp/run1 [--region IA] [--state /tmp/run0/state.json] [--law law.json] [--levers false] [--answer cli]
```

- `--region IA`：手工喂一条“网络看着像爱荷华”的线索（线上由 Vercel 的请求头给）。
- `--state`：接着上一回合存下的对话往下说。
- 请求固定带测试 cookie、`channel: web`、`test`、`more`（再想一下），`levers` 默认开。
- 结果：`reply.txt`、`state.json`、`result.json`（步骤、给了什么、问了几次模型、拦下了什么）。

## 谁来回答

**claude 命令行已登录的电脑**：加 `--answer cli`，全自动。

**云端（默认 mail）**：后台起 `run.ts`，然后循环：

1. `node scripts/stand-in/next.mjs /tmp/run1`：打印待回答的 `REQUEST / MODEL / ANSWER`，跑完打印 `DONE`。
2. 每个请求起一个**新的**子代理（MODEL 是 sonnet/haiku 就用那个模型；websearch 用 sonnet），只给它这一段话：

> You are answering one raw model API request on behalf of the model it was addressed to. Read the file <REQUEST> (the whole file) with the Read tool. Follow the system message and conversation inside it exactly, as that model would. Write your answer with the Write tool to <ANSWER> in the JSON format the file asks for, and nothing else. Use no other tool. Reply with just "done".

   websearch 的请求把 “Use no other tool” 改成 “You may also use WebSearch and WebFetch”。
3. 别让回答的代理看考题说明和判词，一个代理只答一个请求。

同时跑几段对话就用几个 `--out` 目录。

## 叠到旧版代码上

```bash
git worktree add /tmp/old c9f2e532 && cp -r scripts/stand-in /tmp/old/scripts/ && ln -s "$PWD/node_modules" /tmp/old/node_modules && (cd /tmp/old && node scripts/gen-feature-index.mjs)
```

## 和线上不一样的地方

- 思考强度、思考过程：子代理调不了 effort，请求里只写着线上要的强度。
- 模型版本是子代理当时的 Sonnet/Haiku。
- 没有库连接的机器：法条和章程样本只有 `--law` 给的那些（`{"law_passage":[{state,title,url,read,body}],"sample_passage":[…]}`），按词面挑；招的向量按词面算。有 `POSTGRES_URL` 时读照常、写全部吞掉；有网关钥匙时向量照线上算（余额低于 0.20 美元不跑）。
- 发信、短信、电话的钥匙从环境里拿掉，非 GET 的外部请求一律拦下。
