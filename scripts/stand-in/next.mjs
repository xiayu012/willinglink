// 等下一个要回答的请求：node scripts/stand-in/next.mjs <out 目录>。打印请求文件、该用的模型、答案写到哪；跑完了打印 DONE。
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
const dir = resolve(process.argv[2]);
const until = Date.now() + 100_000;
for (;;) {
  const open = existsSync(dir) ? readdirSync(dir).map((f) => f.match(/^(\d+)\.(\w+)\.req\.md$/)).filter((m) => m && !existsSync(join(dir, `${m[1]}.ans.json`))) : [];
  if (open.length) { for (const m of open) console.log(`REQUEST ${join(dir, m[0])}\nMODEL ${m[2]}\nANSWER ${join(dir, `${m[1]}.ans.json`)}`); break; }
  if (existsSync(join(dir, 'finished'))) { console.log(`DONE ${readFileSync(join(dir, 'finished'), 'utf8')}`); break; }
  if (Date.now() > until) { console.log('WAIT (nothing yet, run again)'); break; }
  await new Promise((r) => setTimeout(r, 500));
}
