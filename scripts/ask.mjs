// 同时问网站 AI 好几件事，每件一轮：node scripts/ask.mjs <文件…>（每个文件一件事，纯文字）
// 或 node scripts/ask.mjs --text "…"。钥匙从 ~/.config/fretgone/api-keys.json 里取 lab 那把。
// --own：不问线上、不花网关的钱，在本机跑网站代码、用自己的 Claude 用量回答（scripts/stand-in/README.md）。测试默认用它。
// 只管手上这几件；对很多对象各问一遍的，走 scripts/paid-batch.mjs。
import { spawn } from 'node:child_process';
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
  const own = process.argv.includes('--own');
  const args = process.argv.slice(2).filter((a) => a !== '--own'), at = args.indexOf('--text');
  const things = at >= 0 ? [['text', args[at + 1]]] : args.map((f) => [path.basename(f), fs.readFileSync(f, 'utf8')]);
  if (!things.length || things.length > MOST) throw new Error(`一次 1 到 ${MOST} 件`);
  const began = Date.now();
  if (own) {
    const how = process.env.STAND_IN_ANSWER ?? 'mail';
    await Promise.all(things.map(([name, text], i) => new Promise((done) => {
      const out = path.join(os.tmpdir(), `stand-in-${began}-${i}`);
      console.log(`${name} → ${out}${how === 'mail' ? `（回答请求：node scripts/stand-in/next.mjs ${out}）` : ''}`);
      spawn('npx', ['tsx', 'scripts/stand-in/run.ts', '--text', text, '--out', out, '--answer', how], { stdio: 'inherit', shell: process.platform === 'win32' }).on('close', done);
    })));
    process.exit(0);
  }
  await Promise.all(things.map(async ([name, text]) => {
    const r = await ask(text).catch((e) => ({ error: e.message }));
    console.log(`\n===== ${name} ${Math.round((Date.now() - began) / 1000)} 秒 $${(r.cost_usd ?? 0).toFixed(3)} ${r.conversation ?? ''}\n${r.error ? `没答上：${r.error}` : `${r.reply}\n\n[下一步] ${r.next.map((x) => x.title).join('；')}\n\n[信] ${r.letter ? `${r.letter.subject}\n${r.letter.body}` : '没有'}`}`);
  }));
}
