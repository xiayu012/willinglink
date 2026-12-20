// 网页访客提的自动开发，合并前的门（jimmy 2026-12-20：开发好“各方面也考虑了一下，没什么问题”就立刻给他用）。
// 来的是任何人，所以只许写功能和它的信：路径之外的改动、碰密钥、联网、执行命令的代码，一律不合并（停在 PR 等人看）。
// 用法：node scripts/check-web-build.mjs <base>；退出码 0 = 可以自动合并。要在跑它写的任何代码之前执行。
import { execFileSync } from 'node:child_process';

const git = (...a) => execFileSync('git', a, { encoding: 'utf8' });
const base = process.argv[2] || 'origin/main';
const ALLOWED = [/^lib\/fretgone\/features\/defs\/[a-z0-9-]+\.ts$/, /^workers\/gmail\/[a-z0-9-]+\.mjs$/, /^lib\/fretgone\/open\/guide-(cards|notes|flows)\.ts$/, /^lib\/fretgone\/features\/(index|all)[a-z.-]*\.ts$/];
// 收发邮件短信、对话、开发流程本身和法条清单都不许动。
const PROTECTED = /^workers\/gmail\/(poller|brain|intake|email-ai|feature-pipeline|self-serve|law-sweeps|law-notes|read-files|sms|voice|ai-call|emergency)/;
const FORBIDDEN = /process\.|\bfetch\s*\(|XMLHttpRequest|WebSocket|\beval\s*\(|new Function|child_process|\brequire\s*\(|\bimport\s*\(|['"]node:|globalThis|Deno\.|Bun\.|§/;

const bad = [];
const changed = git('diff', '--name-status', `${base}...HEAD`).trim().split('\n').filter(Boolean).map((l) => l.split('\t'));
if (!changed.length) bad.push('nothing was written');
for (const [kind, ...paths] of changed) {
  const file = paths.at(-1);
  if (kind !== 'A' && kind !== 'M') bad.push(`${kind} ${file}: only adding and changing files`);
  if (PROTECTED.test(file) || !ALLOWED.some((r) => r.test(file))) bad.push(`${file}: outside what a web request may change`);
  const added = git('diff', `${base}...HEAD`, '--', file).split('\n').filter((l) => l.startsWith('+') && !l.startsWith('+++')).map((l) => l.slice(1));
  // 生成的注释汇总抄的是别处的注释，只看生成它的源文件。
  if (file.endsWith('guide-notes.ts')) continue;
  for (const line of added) {
    if (FORBIDDEN.test(line)) bad.push(`${file}: not allowed: ${line.trim().slice(0, 100)}`);
    const from = /^\s*(import|export)\b[^'"]*\bfrom\s+['"]([^'"]+)['"]/.exec(line)?.[2];
    if (from && !/^(\.\.?\/|@\/workers\/gmail\/|@\/lib\/fretgone\/features\/)/.test(from)) bad.push(`${file}: import from ${from}`);
  }
}
if (process.argv.includes('--ids')) {
  console.log(changed.map(([, ...p]) => /^lib\/fretgone\/features\/defs\/([a-z0-9-]+)\.ts$/.exec(p.at(-1))?.[1]).filter((x) => x && x !== 'index').join(','));
  process.exit(0);
}
if (bad.length) {
  console.error(bad.join('\n'));
  process.exit(1);
}
console.log(`ok: ${changed.length} files`);
