// 把研究库里读帖写下的走法装进网站库的 fretgone.route_book（2026-12-26）。在有两个库连接和网关钥匙的电脑上跑：
//   RESEARCH_URL=<研究库 weathered-salad> POSTGRES_URL=<网站库 small-bird> AI_GATEWAY_API_KEY=... npx tsx scripts/route-load.mjs
// 整理和对法条用的是 route-text.ts、route-law.ts；装过的行不再编码，可以反复跑。最后按州打印法条库里找不到的条号和出现次数。
// 没有研究库的连接时，先把行导成文件：ROUTE_ROWS=<JSON 文件，每行 post_id、ends_when、steps、words> 代替 RESEARCH_URL。
// DRY=1 只打印会装几行和缺哪些条号，不编码、不写库。RECITE=1 另把已装的行重新对一遍条号（法条库补过、或对条号的写法改过以后跑）。
// 装完接着跑 route-english.mjs：库里统一英文。
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import postgres from 'postgres';
import { embeddings } from './paid-batch.mjs';

// 网站的代码是 TS、按 CommonJS 走（所以要用 tsx 跑）。
const require = createRequire(import.meta.url);
const { routeText } = require('../lib/fretgone/brain/route-text.ts');
const { parseCites, pickPassage } = require('../lib/fretgone/brain/route-law.ts');
const { isBill } = require('../lib/fretgone/brain/law-search.ts');
const { MODEL, unit } = require('../lib/fretgone/brain/similar-routes.ts');

const { RESEARCH_URL, ROUTE_ROWS, POSTGRES_URL, AI_GATEWAY_API_KEY, DRY, RECITE } = process.env;
if (!(RESEARCH_URL || ROUTE_ROWS) || !POSTGRES_URL || (!DRY && !AI_GATEWAY_API_KEY)) throw new Error('need RESEARCH_URL, POSTGRES_URL and AI_GATEWAY_API_KEY');
const open = (u) => postgres(u, { max: 4, prepare: false });
const from = ROUTE_ROWS ? undefined : open(RESEARCH_URL), to = open(POSTGRES_URL);

const found = new Map();
async function lookup(c) {
  const key = `${c.state} ${c.act ?? ''} ${c.sec}`;
  if (!found.has(key)) {
    const some = await to`select id, url, body from fretgone.law_passage where state = ${c.state} and strpos(body, ${c.sec}) > 0 limit 200`;
    found.set(key, pickPassage(c, some.filter((p) => !isBill(p.url ?? '')))?.id ?? '');
  }
  return found.get(key);
}

try {
  const rows = ROUTE_ROWS ? JSON.parse(readFileSync(ROUTE_ROWS, 'utf8')) : await from`select c.post_id, c.ends_when, c.steps, left(coalesce(p.title, '') || ' ' || coalesce(p.body, ''), 4000) as words
    from public.post_chain c join public.post p on p.id = c.post_id
    where c.reader is distinct from '作废' and coalesce(c.ends_when, '') <> '' and jsonb_typeof(c.steps) = 'array'
    order by c.post_id`;
  const had = new Set((await to`select source from fretgone.route_book`).map((r) => r.source));
  const missing = new Map();
  const ready = [], again = [];
  for (const r of rows) {
    const text = routeText(r.ends_when, typeof r.steps === 'string' ? JSON.parse(r.steps) : r.steps);
    if (!text || !String(r.words).trim()) continue;
    const known = [...new Set(text.laws.flatMap((l) => parseCites(l).map((c) => c.state)).filter((s) => s !== 'US'))];
    const cites = [];
    for (const [line, law] of text.laws.entries()) {
      for (const c of parseCites(law, known.length === 1 ? known[0] : '')) {
        const id = await lookup(c);
        if (id) cites.push({ line, ...c, id });
        else {
          const key = `${c.state}\t${c.act ? `${c.act} ` : ''}${c.sec}`;
          missing.set(key, (missing.get(key) ?? 0) + 1);
        }
      }
    }
    const source = `post:${r.post_id}`;
    if (!had.has(source)) ready.push({ source, words: String(r.words), cites, ...text });
    else if (RECITE) again.push({ source, cites });
  }
  console.log(`research rows ${rows.length}, already stored ${had.size}, to store ${ready.length}, statute numbers matched ${[...found.values()].filter(Boolean).length} of ${found.size}`);
  let usd = 0, added = 0;
  if (!DRY) {
    for (let i = 0; i < ready.length; i += 100) {
      const some = ready.slice(i, i + 100);
      const j = await embeddings(some.map((r) => r.words), { model: MODEL, token: AI_GATEWAY_API_KEY });
      // 原帖和走法各算一串再相加：只按原帖，常常找来不是一类的事（树枝砸车找来轮胎印赔偿）。2026-12-26 八件事对照过。
      const w = await embeddings(some.map((r) => `${r.endsWhen}\n${r.steps}`), { model: MODEL, token: AI_GATEWAY_API_KEY });
      const both = some.map((_, k) => { const a = unit(j.data[k].embedding), b = unit(w.data[k].embedding); return unit(a.map((x, m) => x + b[m])); });
      usd += Number(j.usage?.cost ?? 0) + Number(w.usage?.cost ?? 0);
      for (const [k, r] of some.entries()) await to`insert into fretgone.route_book (source, ends_when, steps, cites, vec) values (${r.source}, ${r.endsWhen}, ${r.steps}, ${to.json(r.cites)}, ${`[${both[k].join(',')}]`}::halfvec) on conflict (source) do nothing`;
      added += some.length;
    }
  }
  let recited = 0;
  if (!DRY) for (let i = 0; i < again.length; i += 200) {
    const p = again.slice(i, i + 200);
    recited += (await to`update fretgone.route_book t set cites = x.c::jsonb from (select unnest(${p.map((x) => x.source)}::text[]) as s, unnest(${p.map((x) => JSON.stringify(x.cites))}::text[]) as c) x where t.source = x.s and t.cites is distinct from x.c::jsonb returning 1`).length;
  }
  if (RECITE) console.log(`rows whose statute links changed: ${recited} of ${again.length}`);
  const [{ n }] = await to`select count(*)::int as n from fretgone.route_book`;
  console.log(`added ${added}, table now ${n}, cost $${usd.toFixed(3)}`);
  console.log('--- not in the law library (state, section, times)');
  for (const [key, times] of [...missing].sort((a, b) => a[0].split('\t')[0].localeCompare(b[0].split('\t')[0]) || b[1] - a[1])) console.log(`${key}\t${times}`);
} finally {
  await from?.end();
  await to.end();
}
