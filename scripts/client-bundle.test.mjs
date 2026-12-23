// 浏览器端的页面不能带进 node: 模块，否则线上构建整个失败（next dev 和 tsc 都看不出来；2026-12-23 PR 1111 真的发生过）。
// 从每个 "use client" 组件出发顺着 import 走，走到 node: 就报出整条路。
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const walk = (dir) => readdirSync(dir, { withFileTypes: true }).flatMap((e) => e.isDirectory() ? walk(join(dir, e.name)) : /\.tsx?$/.test(e.name) ? [join(dir, e.name)] : []);
const find = (from, spec) => {
  const base = spec.startsWith('@/') ? join(root, spec.slice(2)) : spec.startsWith('.') ? join(dirname(from), spec) : null;
  return base && ['', '.ts', '.tsx', '.mjs', '/index.ts', '/index.tsx'].map((x) => base + x).find((x) => existsSync(x) && statSync(x).isFile());
};
const IMPORT = /^\s*(?:import|export)\s+(?!type\b)(?:[^'";]*?\sfrom\s+)?['"]([^'"]+)['"]/gm;
const seen = new Set();
const bad = [];
const visit = (file, path) => {
  if (seen.has(file)) return;
  seen.add(file);
  const text = readFileSync(file, 'utf8');
  if (path.length && /^\s*['"]use server['"]/.test(text)) return; // 服务器动作只留一个调用口，不进浏览器
  for (const [, spec] of text.matchAll(IMPORT)) {
    const here = [...path, relative(root, file)];
    if (spec.startsWith('node:')) bad.push([...here, spec].join(' > '));
    const next = /\.(css|json)$/.test(spec) ? null : find(file, spec);
    if (next) visit(next, here);
  }
};
const clients = ['app', 'components'].flatMap((d) => walk(join(root, d))).filter((f) => /^(?:\s|\/\/.*|\/\*[\s\S]*?\*\/)*['"]use client['"]/.test(readFileSync(f, 'utf8')));
assert.ok(clients.length > 20);
for (const f of clients) visit(f, []);
assert.ok(seen.has(join(root, 'workers/gmail/public-records.mjs')));
assert.deepEqual(bad, [], `这些会让线上构建失败：\n${bad.join('\n')}`);
console.log(`client bundle ok: ${clients.length} components, ${seen.size} files, no node: modules`);
