// 等下一个要回答的请求：node scripts/stand-in/next.mjs <out 目录>。打印请求文件、该用的模型、答案写到哪；跑完了打印 DONE。
// 目录里还有子目录的（mother.ts 一次跑好几段对话），子目录里的请求一起列出来；DONE 只看给的这个目录。
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
const dir = resolve(process.argv[2]);
const until = Date.now() + 100_000;
for (;;) {
  const inside = existsSync(dir) ? [dir, ...readdirSync(dir, { withFileTypes: true }).filter((e) => e.isDirectory() && !existsSync(join(dir, e.name, 'finished'))).map((e) => join(dir, e.name))] : [];
  const open = inside.flatMap((at) => readdirSync(at).map((f) => f.match(/^(\d+)\.(\w+)\.req\.md$/)).filter((m) => m && !existsSync(join(at, `${m[1]}.ans.json`))).map((m) => ({ at, m })));
  if (open.length) { for (const { at, m } of open) console.log(`REQUEST ${join(at, m[0])}\nMODEL ${m[2]}\nANSWER ${join(at, `${m[1]}.ans.json`)}`); break; }
  if (existsSync(join(dir, 'finished'))) { console.log(`DONE ${readFileSync(join(dir, 'finished'), 'utf8')}`); break; }
  if (Date.now() > until) { console.log('WAIT (nothing yet, run again)'); break; }
  await new Promise((r) => setTimeout(r, 500));
}
