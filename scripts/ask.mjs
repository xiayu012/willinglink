// 同时问网站 AI 好几件事，每件一轮：node scripts/ask.mjs <文件…>（每个文件一件事，纯文字）
// 或 node scripts/ask.mjs --text "…"。钥匙从 ~/.config/fretgone/api-keys.json 里取 lab 那把。
// 只管手上这几件；对很多对象各问一遍的，走 scripts/paid-batch.mjs。
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const MOST = 8;
export async function ask(text, { conversation, options, key = JSON.parse(fs.readFileSync(path.join(os.homedir(), '.config', 'fretgone', 'api-keys.json'), 'utf8')).lab, request = fetch } = {}) {
  const res = await request('https://fretgone.com/api/open/v1/ask', {
    method: 'POST', headers: { 'content-type': 'application/json', authorization: `Bearer ${key}` },
    body: JSON.stringify({ text, ...(conversation ? { conversation } : {}), ...(options ? { options } : {}) }), signal: AbortSignal.timeout(300_000),
  });
  const got = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(`${res.status} ${got.error ?? ''}`);
  return got;
}

if (process.argv[1]?.endsWith('ask.mjs')) {
  const args = process.argv.slice(2), at = args.indexOf('--text');
  const things = at >= 0 ? [['text', args[at + 1]]] : args.map((f) => [path.basename(f), fs.readFileSync(f, 'utf8')]);
  if (!things.length || things.length > MOST) throw new Error(`一次 1 到 ${MOST} 件`);
  const began = Date.now();
  await Promise.all(things.map(async ([name, text]) => {
    const r = await ask(text).catch((e) => ({ error: e.message }));
    console.log(`\n===== ${name} ${Math.round((Date.now() - began) / 1000)} 秒 $${(r.cost_usd ?? 0).toFixed(3)} ${r.conversation ?? ''}\n${r.error ? `没答上：${r.error}` : `${r.reply}\n\n[下一步] ${r.next.map((x) => x.title).join('；')}\n\n[信] ${r.letter ? `${r.letter.subject}\n${r.letter.body}` : '没有'}`}`);
  }));
}
