// 开工闸（2026-12-21）：扫描和网站 AI 共用一个网关余额。那天七个主题整批重跑把余额花光（联网搜索 sonar 2722 次约 $7.95），网站 AI 跟着答不了话。
// 所以开工前先由代码查余额、估价，不靠人记得：余额低于 $5 或查不到就不跑；预计超过 $2（LAW_SWEEP_MAX_USD）就停下，等 jimmy 点头后用 LAW_SWEEP_APPROVED=1 再跑。
// 通用规矩（2026-12-21 jimmy：从“跑了八百多次”这个现象想到根本的规则，写成代码）：
//  1. 只为变了的东西花钱：对账答案按问法缓存 30 天（audit.mjs），兜底搜索 7 天内查过的辖区不再查（extract.mjs），摘句按提示词缓存。估价只算没缓存的。
//  2. 新问法先小样：某主题要新问的辖区超过 SAMPLE_MAX 个、且这个问法还没跑过小样，就只挑 SAMPLE_MAX 个辖区试跑，停下来看结果；小样跑过（out/sampled-<主题>-<问法指纹>）才许全量。
//  3. 余额底线 $5、单次上限 $2（超了要 jimmy 点头），中途 402 全停（run_topic.sh）。
// 用法：node budget.mjs <主题...>   写 out/plan.json（每个主题 full 或 sample + 辖区名单）。
// 退出码 0 = 可以按 plan 跑；3 = 余额不够或查不到；4 = 预计花费超上限，要先问。
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const MIN_BALANCE = Number(process.env.LAW_SWEEP_MIN_BALANCE || 5);
const MAX_USD = Number(process.env.LAW_SWEEP_MAX_USD || 2);
// 单价按 12-21 实账：sonar 每次约 $0.0029；Luna 摘句每辖区约 $0.001（缓存命中不花钱，这里按全花估，偏保守）。
const SONAR = 0.003, LUNA = 0.001, JURIS = 56;
// 每个没摘到句子的辖区：兜底最多三种问法 + 对账一问。
const FALLBACK_PER_MISS = 3;
const SAMPLE_MAX = Number(process.env.LAW_SWEEP_SAMPLE || 8);
import { auditQuestion, cacheKey, askHash } from './question.mjs';

const topics = process.argv.slice(2);
if (!topics.length) { console.error('用法：node budget.mjs <主题...>'); process.exit(1); }
const T = JSON.parse(fs.readFileSync(path.join(HERE, 'topics.json'), 'utf8'));

const ALL = ['Alabama','Alaska','Arizona','Arkansas','California','Colorado','Connecticut','Delaware','District of Columbia','Florida','Georgia','Hawaii','Idaho','Illinois','Indiana','Iowa','Kansas','Kentucky','Louisiana','Maine','Maryland','Massachusetts','Michigan','Minnesota','Mississippi','Missouri','Montana','Nebraska','Nevada','New Hampshire','New Jersey','New Mexico','New York','North Carolina','North Dakota','Ohio','Oklahoma','Oregon','Pennsylvania','Rhode Island','South Carolina','South Dakota','Tennessee','Texas','Utah','Vermont','Virginia','Washington','West Virginia','Wisconsin','Wyoming','Puerto Rico','Guam','U.S. Virgin Islands','Northern Mariana Islands','American Samoa'];
const readJson = (f, d) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return d; } };

function missNames(t) {
  const R = readJson(path.join(HERE, 'out', t + '.json'), null);
  if (!Array.isArray(R)) return ALL;
  let re = null; try { re = new RegExp(T[t]?.has || '.', 'i'); } catch {}
  const seen = new Set(R.map((r) => r.name));
  return [...R.filter((r) => !(r.kept || []).some((k) => (re ? re.test(k.sentence) : true))).map((r) => r.name), ...ALL.filter((n) => !seen.has(n))];
}
function recentFallback(t) {
  const s = new Set();
  try { for (const l of fs.readFileSync(path.join(process.env.LAW_DB || path.resolve(HERE, '../../.lawdb'), 'web', '_log.jsonl'), 'utf8').split('\n').filter(Boolean)) { const x = JSON.parse(l); if (x.topic === t && Date.now() - Date.parse(x.at) < 7 * 864e5) s.add(x.name); } } catch {}
  return s;
}

const plan = {};
let est = 0;
for (const t of topics) {
  if (!T[t]) { console.error('不认识的主题 ' + t); process.exit(1); }
  const miss = missNames(t);
  const cache = readJson(path.join(HERE, 'out', `audit-cache-${t}.json`), {});
  const fresh = (n) => { const c = cache[cacheKey(auditQuestion(n, T[t].ask))]; return c && Date.now() - c.at < 30 * 864e5; };
  const uncached = miss.filter((n) => !fresh(n));
  const recent = recentFallback(t);
  const marker = path.join(HERE, 'out', `sampled-${t}-${askHash(T[t].ask)}`);
  let mode = 'full', states = ALL;
  if (uncached.length > SAMPLE_MAX && !fs.existsSync(marker)) {
    mode = 'sample';
    const step = uncached.length / SAMPLE_MAX; // 均匀挑，别总挑字母表开头那几个
    states = Array.from({ length: SAMPLE_MAX }, (_, k) => uncached[Math.floor(k * step)]);
  }
  const inRun = new Set(states);
  const c = states.length * LUNA
    + miss.filter((n) => inRun.has(n) && !recent.has(n)).length * FALLBACK_PER_MISS * SONAR
    + uncached.filter((n) => inRun.has(n)).length * SONAR;
  est += c;
  plan[t] = { mode, states, marker: path.basename(marker) };
  console.log(`估价 ${t}: ${mode === 'sample' ? `新问法，先跑 ${states.length} 个辖区的小样` : '全量'}；没摘到 ${miss.length}，对账要新问 ${uncached.length}，约 $${c.toFixed(2)}`);
}
console.log(`估价合计约 $${est.toFixed(2)}（上限 $${MAX_USD}）`);

const tok = (process.env.AI_GATEWAY_API_KEY || '').trim();
let balance = null;
try {
  const r = await fetch('https://ai-gateway.vercel.sh/v1/credits', { headers: { authorization: 'Bearer ' + tok }, signal: AbortSignal.timeout(20000) });
  const j = await r.json();
  const b = Number(j?.balance);
  if (r.ok && Number.isFinite(b)) balance = b;
} catch {}
if (balance === null) { console.error('STOP: 查不到网关余额，不跑'); process.exit(3); }
console.log(`网关余额 $${balance.toFixed(2)}（底线 $${MIN_BALANCE}）`);
if (balance < MIN_BALANCE) { console.error('STOP: 余额低于底线，不跑（网站 AI 也用这个余额）'); process.exit(3); }
if (balance - est < MIN_BALANCE) { console.error('STOP: 跑完余额会低于底线，不跑'); process.exit(3); }
if (est > MAX_USD && process.env.LAW_SWEEP_APPROVED !== '1') { console.error(`STOP: 预计 $${est.toFixed(2)} 超过 $${MAX_USD}，先问 jimmy；他同意后带 LAW_SWEEP_APPROVED=1 再跑`); process.exit(4); }
fs.writeFileSync(path.join(HERE, 'out', 'plan.json'), JSON.stringify(plan, null, 1));
console.log('开工闸通过');
