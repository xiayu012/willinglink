// 批量调模型的唯一入口（老板 2026-12-21：“从表层的现象思考到根本的通用的规则”）。
// 起因：一晚上 75 分钟联网搜索约 2500 次、$7.3，把网站 AI 的余额也花光。根子不是价钱，是“问法没试准就全国跑，改一个字又全部重问，停了没存又重来”。
// 所以规则写成代码，不靠记得：
//   1. 先考后跑：每种问法先过已知答案的考题（至少 3 道，正例反例都要有），不过不许全量。改了问法，考题自动重考。
//   2. 问过不再问：每个回答一到手就落盘；问法和材料没变直接用旧答案。中途停、断电，重跑只补没做的。
//   3. 没有“全部重来”的开关：要重问只能用 redo 点名。
//   4. 先估后花：用考题的实际花费估全量，超过上限不开工；跑的时候按实际花费数，到上限就停。
//   5. 余额不留底（老板 2026-12-21：“五块钱的限制彻底去掉……花光了就自动停下来”）：网关拒绝（401/402）立刻全停，已问到的都存着。
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

const GATEWAY = 'https://ai-gateway.vercel.sh/v1';
export class Stop extends Error {}

/** 向量化没有“考题”可做，但同样不绕过这道闸：网关拒绝（401/402/403）立刻全停；做过的由调用方记下、不做第二遍。 */
export async function embeddings(input, { model, token = process.env.AI_GATEWAY_API_KEY || '', request = fetch } = {}) {
  for (let tries = 0; ; tries++) {
    const res = await request('https://ai-gateway.vercel.sh/v1/embeddings', { method: 'POST', headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' }, body: JSON.stringify({ model, input }), signal: AbortSignal.timeout(90_000) }).catch(() => null);
    if (res && [401, 402, 403].includes(res.status)) throw new Stop(`gateway refused ${res.status}, stopping`);
    if (res?.ok) return res.json();
    if (tries >= 3) throw new Error(`gateway ${res?.status ?? 'no answer'}`);
    await new Promise((r) => setTimeout(r, 3000 * (tries + 1)));
  }
}

const sha = (x) => crypto.createHash('sha256').update(x).digest('hex').slice(0, 32);
const usdOf = (j) => Number(j?.usage?.cost) || 0;
// 联网搜索模型（perplexity/sonar）把来源网址放在 citations 里、不在正文：一起存下，不然换个地方再问一遍就白花钱。
const textOf = (j) => {
  const t = j?.choices?.[0]?.message?.content || '';
  const c = Array.isArray(j?.citations) ? j.citations.filter((u) => typeof u === 'string') : [];
  return t && c.length ? `${t}\n\nSOURCES:\n${c.join('\n')}` : t;
};

/**
 * @param {object} o
 * @param {string} o.name 这批活的名字（缓存和账本按它分开）
 * @param {any[]} o.items 要做的条目
 * @param {(item: any) => string} o.id 条目的编号
 * @param {(item: any) => object} o.body 这一条发给网关的请求体（model、messages…）
 * @param {{ item: any, want: string, ok: (text: string) => boolean }[]} o.exam 已知答案的考题；want 写期望答案，至少要有两种不同的 want
 * @param {string[]} [o.redo] 点名要重问的编号
 * @param {number} [o.maxUsd] 这一批最多花多少；默认不限（老板 2026-12-21 取消了 2 美元先问的上限），需要时由调用方给
 * @param {number} [o.concurrency]
 * @param {number} [o.timeoutMs] 单条最多等多久；推理模型写长答案要放宽
 * @param {string} [o.dir] 缓存目录
 * @param {string} [o.token]
 * @param {typeof fetch} [o.request]
 * @param {(s: string) => void} [o.log]
 * @returns {Promise<{ answers: Record<string, string>, asked: number, reused: number, failed: string[], usd: number }>}
 */
export async function paidBatch({ name, items, id, body, exam, redo = [], maxUsd = Number.POSITIVE_INFINITY, concurrency = 8, timeoutMs = 90_000, dir = process.env.PAID_BATCH_DIR || '.paid-batch', token = process.env.AI_GATEWAY_API_KEY || '', request = fetch, log = console.log }) {
  if (!Array.isArray(exam) || exam.length < 3 || new Set(exam.map((e) => e.want)).size < 2) throw new Stop(`${name}: 考题至少 3 道，并且正例反例都要有`);
  const box = path.join(dir, name.replace(/[^\w.-]+/g, '_'));
  fs.mkdirSync(box, { recursive: true });
  const fileOf = (b) => path.join(box, `${sha(JSON.stringify(b))}.json`);
  const read = (b) => {
    try {
      return JSON.parse(fs.readFileSync(fileOf(b), 'utf8'));
    } catch {
      return null;
    }
  };
  let usd = 0;
  let asked = 0;
  let stopped = '';

  const balance = async () => {
    const r = await request(`${GATEWAY}/credits`, { headers: { authorization: `Bearer ${token}` }, signal: AbortSignal.timeout(20_000) }).catch(() => null);
    const b = r?.ok ? Number((await r.json())?.balance) : Number.NaN;
    if (!Number.isFinite(b)) throw new Stop(`${name}: 查不到网关余额，不跑`);
    return b;
  };
  /** 问一条；答案先落盘再返回（先写临时文件再改名，断电也不会留半个答案）。 */
  const ask = async (b) => {
    const r = await request(`${GATEWAY}/chat/completions`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${token}` },
      body: JSON.stringify(b),
      signal: AbortSignal.timeout(timeoutMs),
    });
    if (r.status === 401 || r.status === 402) throw new Stop(`${name}: 网关拒绝（${r.status}），全部停下`);
    if (!r.ok) throw new Error(`gateway ${r.status}`);
    const j = await r.json();
    usd += usdOf(j);
    asked++;
    const text = textOf(j);
    if (!text) throw new Error('empty answer');
    const tmp = `${fileOf(b)}.${process.pid}.${asked}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify({ at: new Date().toISOString(), usd: usdOf(j), text }));
    fs.renameSync(tmp, fileOf(b));
    return text;
  };
  const book = (note) => fs.appendFileSync(path.join(dir, 'ledger.jsonl'), `${JSON.stringify({ at: new Date().toISOString(), name, asked, usd: Math.round(usd * 1e5) / 1e5, note })}\n`);

  const again = new Set(redo);
  /** @type {Record<string, string>} */
  const answers = {};
  const todo = [];
  for (const item of items) {
    const old = again.has(id(item)) ? null : read(body(item));
    if (old) answers[id(item)] = old.text;
    else todo.push(item);
  }
  const reused = items.length - todo.length;
  if (!todo.length) {
    log(`${name}: ${reused} 条都问过，没花钱`);
    return { answers, asked, reused, failed: [], usd };
  }

  const start = await balance();


  // 考题也走缓存：问法没变就不重考。单价取考题里最贵的一条。
  let unit = 0;
  const wrong = [];
  try {
    for (const e of exam) {
      const b = body(e.item);
      const text = read(b)?.text ?? (await ask(b));
      unit = Math.max(unit, read(b)?.usd ?? 0);
      if (!e.ok(text)) wrong.push(`${id(e.item)}（应为 ${e.want}）：${text.slice(0, 80)}`);
    }
  } catch (e) {
    book('exam stopped');
    throw e;
  }
  if (wrong.length) {
    book('exam failed');
    throw new Stop(`${name}: 考题错 ${wrong.length} 道，先改问法，不许全量：\n  ${wrong.join('\n  ')}`);
  }
  if (!unit) {
    book('no price');
    throw new Stop(`${name}: 考题没返回花费，估不出全量要多少钱，不跑`);
  }

  const need = unit * todo.length;
  log(`${name}: 考题全过；还要问 ${todo.length} 条（${reused} 条用旧答案），预计 $${need.toFixed(2)}，余额 $${start.toFixed(2)}`);
  if (usd + need > maxUsd) {
    book('over cap');
    throw new Stop(`${name}: 预计 $${need.toFixed(2)}，超过这批的上限 $${maxUsd}`);
  }

  /** @type {string[]} */
  const failed = [];
  let next = 0;
  const worker = async () => {
    while (!stopped && next < todo.length) {
      const item = todo[next++];
      if (usd + unit > maxUsd) {
        stopped = `花到上限 $${maxUsd}`;
        return;
      }
      try {
        answers[id(item)] = await ask(body(item));
      } catch (e) {
        if (e instanceof Stop) stopped = e.message;
        else failed.push(id(item));
      }
    }
  };
  await Promise.all(Array.from({ length: Math.min(concurrency, todo.length) }, worker));
  book(stopped || 'done');
  log(`${name}: 问了 ${asked} 条，花 $${usd.toFixed(3)}${failed.length ? `，${failed.length} 条没答上` : ''}`);
  if (stopped) throw new Stop(`${name}: ${stopped}。问到的都已存下，重跑只补剩下的`);
  return { answers, asked, reused, failed, usd };
}
