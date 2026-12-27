// 收信程序和信件的全部测试，一次跑 3 个（2026-12-21：原来一个接一个，每次要等很久）。
// scripts/ 和 workers/ 里的 *.test.mjs、lib/fretgone/ 里的 *.test.ts 自动找齐，新测试不用登记（2026-12-23：手写名单漏了 22 个，几个分支同时加还会撞）。
// 有一项没过就整体不过，并打出它的输出。
import { execFileSync, spawn } from 'node:child_process';
import { readdirSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
process.chdir(ROOT);
const find = (dir, end = '.test.mjs') => readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
  if (e.isDirectory()) return e.name === 'node_modules' ? [] : find(`${dir}/${e.name}`, end);
  return e.name.endsWith(end) ? [`${dir}/${e.name}`] : [];
});
const TESTS = [...['scripts', 'workers'].flatMap((d) => find(d)), ...find('lib/fretgone', '.test.ts')].sort();

// 收信程序有自己的 package.json（读 PDF、表格），几个测试要用；没装就先装上。
const worker = createRequire(path.join(ROOT, 'workers/gmail/package.json'));
const installed = (name) => (worker.resolve.paths(name) ?? []).some((p) => { try { return Boolean(readFileSync(path.join(p, name, 'package.json'))); } catch { return false; } });
if (!Object.keys(worker('./package.json').dependencies).every(installed)) {
  console.log('installing workers/gmail packages');
  execFileSync('npm install --omit=dev --no-audit --no-fund --no-package-lock', { cwd: 'workers/gmail', shell: true, stdio: ['ignore', 'ignore', 'inherit'] });
}

// 网站那边的测试不许碰真服务：本机配了钥匙也拿掉。
const { AI_GATEWAY_API_KEY, DATABASE_URL, ...offline } = process.env;
const AT_ONCE = Math.min(3, os.availableParallelism());
const run = (file) =>
  new Promise((resolve) => {
    const child = spawn(process.execPath, file.endsWith('.ts') ? ['--import', 'tsx', file] : [file], { stdio: ['ignore', 'pipe', 'pipe'], env: file.endsWith('.ts') ? offline : process.env });
    let out = '';
    child.stdout.on('data', (d) => { out += d; });
    child.stderr.on('data', (d) => { out += d; });
    child.on('error', (e) => resolve({ file, code: 1, out: String(e) }));
    child.on('close', (code) => resolve({ file, code: code ?? 1, out }));
  });
const queue = [...TESTS];
const failed = [];
await Promise.all(Array.from({ length: AT_ONCE }, async () => {
  for (let file = queue.shift(); file; file = queue.shift()) {
    const r = await run(file);
    if (r.code) {
      failed.push(file);
      console.error(`\nFAILED ${file}\n${r.out}`);
    }
  }
}));
console.log(failed.length ? `${failed.length} of ${TESTS.length} test files failed: ${failed.join(', ')}` : `all ${TESTS.length} test files passed`);
process.exitCode = failed.length ? 1 : 0;
