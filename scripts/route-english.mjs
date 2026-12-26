// 把 fretgone.route_book 里还是中文的走法和提醒翻成英文（2026-12-26：中文的走法会让用中文的人偶尔收到英文回话，反过来也一样，所以库里统一英文）。
// 装完新走法（route-load.mjs）以后跑一次；翻过的不再翻，断了可以接着跑。POSTGRES_URL、AI_GATEWAY_API_KEY 必填，PAID_DIR 是存答案的目录，DRY=1 只数。
// 每条要行数一样、没有中文剩下才写回；不合格的换一个强一点的模型再翻一次，还不行就留着（similar-routes.ts 不会拿出含中文的行）。
import postgres from 'postgres';
import { pathToFileURL } from 'node:url';
import { paidBatch } from './paid-batch.mjs';

const MODELS = [['route-en-hy-mt2-pro', 'tencent/hy-mt2-pro'], ['route-en-fix', 'anthropic/claude-haiku-5.5']];
const zh = (t) => /[\u4e00-\u9fff]/.test(t);
const tidy = (t) => t.trim().replace(/\n{2,}/g, '\n');

export const sourceText = (r) => (r.source.startsWith('note:') ? r.steps.replace(/\n/g, ' ') : `${r.steps}\nDONE: ${r.ends_when}`);

/** 翻好的字拆回两栏；行数不对、还有中文、少了一大截的不要。 */
export function parted(r, answer) {
  const a = tidy(String(answer ?? ''));
  if (!a || zh(a)) return undefined;
  if (r.source.startsWith('note:')) return { steps: a.replace(/\s*\n\s*/g, ' '), ends_when: '' };
  const lines = a.split('\n'), end = lines.at(-1);
  if (lines.length !== sourceText(r).split('\n').length || !/^DONE\s*:/i.test(end) || a.length < sourceText(r).length * 0.8) return undefined;
  return { steps: lines.slice(0, -1).join('\n'), ends_when: end.replace(/^DONE\s*:\s*/i, '') };
}

const body = (model) => (r) => ({ model, max_tokens: 1500, messages: [{ role: 'user', content: `Translate into plain American English, line by line. Keep exactly the same number of lines in the same order. "业主" is owner, "董事会" board, "协会" association, "物业" manager, "网站" or "系统" our site, "然后：" becomes "then:", "某某" someone, "那笔钱" the amount. "A→B：" becomes "A to B:". Leave text already in English as it is. Keep section numbers and quotes unchanged. Return only the translation.\n\n${sourceText(r)}` }] });

const EXAM = [
  [{ source: 'post:x1', steps: '业主→邻居：说好每天几点以后不打鼓；然后：邻居答应或拒绝\n业主→董事会：交噪音记录，要求按规则处理；然后：书面答复', ends_when: '邻居晚上不再打鼓。' }, /drum/i],
  [{ source: 'post:x2', steps: '业主→协会：要泳池维修的合同和发票；然后：交或不交\n业主→董事会：要求开会说明', ends_when: '泳池账目公开。' }, /pool/i],
  [{ source: 'note:x3', steps: '太阳能板被拒时，先要董事会写明依据哪一条规则。', ends_when: '' }, /solar/i],
];

async function main() {
  const sql = postgres(process.env.POSTGRES_URL, { max: 3, prepare: false });
  try {
    let left = [...await sql`select source, steps, ends_when from fretgone.route_book where steps ~ '[一-鿿]' or ends_when ~ '[一-鿿]' order by source`];
    console.log('still in Chinese', left.length);
    for (const [name, model] of process.env.DRY ? [] : MODELS) {
      if (!left.length) break;
      const done = [];
      const missed = [];
      // 一批六十条：翻译服务常常临时停，停了只丢这一批。
      for (let i = 0; i < left.length; i += 60) {
        const part = left.slice(i, i + 60);
        const r = await paidBatch({ name, items: part, id: (x) => x.source, body: body(model), exam: EXAM.map(([item, re]) => ({ item, want: String(re), ok: (t) => Boolean(parted(item, t)) && re.test(t) })), concurrency: 5, maxUsd: 0.5, ...(process.env.PAID_DIR ? { dir: process.env.PAID_DIR } : {}), log: () => {} });
        for (const x of part) { const p = parted(x, r.answers[x.source]); if (p) done.push({ source: x.source, ...p }); else missed.push(x); }
      }
      let n = 0;
      for (let i = 0; i < done.length; i += 200) {
        const p = done.slice(i, i + 200);
        n += (await sql`update fretgone.route_book t set steps = x.steps, ends_when = x.ends from (select unnest(${p.map((d) => d.source)}::text[]) as s, unnest(${p.map((d) => d.steps)}::text[]) as steps, unnest(${p.map((d) => d.ends_when)}::text[]) as ends) x where t.source = x.s returning 1`).length;
      }
      console.log(name, 'written', n, 'not good enough', missed.length);
      left = missed;
    }
    if (left.length) console.log('left in Chinese:', left.map((x) => x.source).join(' ').slice(0, 1500));
  } finally {
    await sql.end();
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await main();
