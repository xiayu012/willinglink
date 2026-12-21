// 开工闸（2026-12-21）：扫描和网站 AI 共用一个网关余额。那天七个主题整批重跑把余额花光（联网搜索 sonar 2722 次约 $7.95），网站 AI 跟着答不了话。
// 所以开工前先由代码查余额、估价，不靠人记得：余额低于 $5 或查不到就不跑；预计超过 $2（LAW_SWEEP_MAX_USD）就停下，等 jimmy 点头后用 LAW_SWEEP_APPROVED=1 再跑。
// 用法：node budget.mjs <主题...>   退出码 0 = 可以跑；3 = 余额不够或查不到；4 = 预计花费超上限，要先问。
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const MIN_BALANCE = Number(process.env.LAW_SWEEP_MIN_BALANCE || 5);
const MAX_USD = Number(process.env.LAW_SWEEP_MAX_USD || 2);
// 单价按 12-21 实账：sonar 每次约 $0.0029；Luna 摘句每辖区约 $0.001（缓存命中不花钱，这里按全花估，偏保守）。
const SONAR = 0.003, LUNA = 0.001, JURIS = 56;
// 每个没摘到句子的辖区：兜底最多三种问法 + 对账一问。
const SEARCHES_PER_MISS = 4;

const topics = process.argv.slice(2);
if (!topics.length) { console.error('用法：node budget.mjs <主题...>'); process.exit(1); }
const T = JSON.parse(fs.readFileSync(path.join(HERE, 'topics.json'), 'utf8'));

function misses(t) {
  const f = path.join(HERE, 'out', t + '.json');
  if (!fs.existsSync(f)) return JURIS;
  try {
    const R = JSON.parse(fs.readFileSync(f, 'utf8'));
    let re = null; try { re = new RegExp(T[t]?.has || '.', 'i'); } catch {}
    return R.filter((r) => !(r.kept || []).some((k) => (re ? re.test(k.sentence) : true))).length;
  } catch { return JURIS; }
}

let est = 0;
for (const t of topics) {
  const m = misses(t);
  const c = JURIS * LUNA + m * SEARCHES_PER_MISS * SONAR;
  est += c;
  console.log(`估价 ${t}: 没摘到 ${m} 个辖区，约 $${c.toFixed(2)}`);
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
console.log('开工闸通过');
