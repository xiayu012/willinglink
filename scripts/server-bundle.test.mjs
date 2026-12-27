// 网站构建不能引到收信程序才装的东西，否则线上构建整个失败（next dev、tsc、worker 测试都看不出来；2026-12-27 一天里发生过：PR 1819、1835 修的就是这个）。
// 从 app/** 和 lib/** 出发顺着 import 走（含动态 import 和 workers/gmail/*.mjs），引到了就报出整条路。
// 修法：把网站要用的那部分拆进不碰这些东西的模块，或由 poller.mjs 经参数递进去。
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { builtinModules } from 'node:module';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';

const root = fileURLToPath(new URL('..', import.meta.url));
const pkg = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));
const DECLARED = new Set(Object.keys({ ...pkg.dependencies, ...pkg.devDependencies }));
/** 就算哪天进了根 package.json，也不该进网站。别的收信程序专用包靠“根 package.json 里没有”拦。 */
const POLLER_ONLY = new Set(['pdfjs-dist', 'nodemailer', 'imapflow']);
const CODE = /\.(tsx?|mjs|js)$/;
const walk = (dir) => readdirSync(dir, { withFileTypes: true }).flatMap((e) => e.isDirectory() ? (e.name === 'node_modules' ? [] : walk(join(dir, e.name))) : CODE.test(e.name) && !/\.test\.|\.d\.ts$/.test(e.name) ? [join(dir, e.name)] : []);
const find = (from, spec) => {
  const base = spec.startsWith('@/') ? join(root, spec.slice(2)) : spec.startsWith('.') ? join(dirname(from), spec) : null;
  return base && ['', '.ts', '.tsx', '.mjs', '.js', '/index.ts', '/index.tsx'].map((x) => base + x).find((x) => existsSync(x) && statSync(x).isFile());
};

/** 打包时会跟过去的引用（只引类型的不算），以及这个文件有没有用 import.meta.url。 */
function read(file) {
  const specs = [];
  let metaUrl = false;
  const visit = (n) => {
    if (ts.isImportDeclaration(n) && !n.importClause?.isTypeOnly) specs.push(n.moduleSpecifier.text);
    else if (ts.isExportDeclaration(n) && !n.isTypeOnly && n.moduleSpecifier) specs.push(n.moduleSpecifier.text);
    else if (ts.isCallExpression(n) && (n.expression.kind === ts.SyntaxKind.ImportKeyword || n.expression.getText() === 'require') && n.arguments[0] && ts.isStringLiteralLike(n.arguments[0])) specs.push(n.arguments[0].text);
    else if (ts.isPropertyAccessExpression(n) && n.name.text === 'url' && ts.isMetaProperty(n.expression)) metaUrl = true;
    ts.forEachChild(n, visit);
  };
  visit(ts.createSourceFile(file, readFileSync(file, 'utf8'), ts.ScriptTarget.Latest, true));
  return { specs, metaUrl };
}

const seen = new Set();
const bad = [];
const visit = (file, path) => {
  if (seen.has(file)) return;
  seen.add(file);
  const here = [...path, relative(root, file)];
  const { specs, metaUrl } = read(file);
  if (metaUrl && specs.some((s) => /^(node:)?fs(\/promises)?$/.test(s))) bad.push([...here, 'node:fs + import.meta.url'].join(' > '));
  for (const spec of specs) {
    const next = find(file, spec);
    if (next) { if (CODE.test(next)) visit(next, here); continue; }
    if (spec.startsWith('.') || spec.startsWith('@/') || spec.startsWith('node:') || builtinModules.includes(spec.split('/')[0])) continue;
    const name = spec.split('/').slice(0, spec.startsWith('@') ? 2 : 1).join('/');
    if (POLLER_ONLY.has(name) || !DECLARED.has(name)) bad.push([...here, spec].join(' > '));
  }
};
for (const d of ['app', 'lib']) for (const f of walk(join(root, d))) visit(f, []);
assert.ok(seen.size > 500 && [...seen].some((f) => f.startsWith(join(root, 'workers/gmail/'))), '引用没跟到 workers/gmail，这个测试失灵了');
assert.deepEqual(bad, [], `这些会让线上构建失败：\n${bad.join('\n')}`);
console.log(`server bundle ok: ${seen.size} files, nothing poller-only`);
