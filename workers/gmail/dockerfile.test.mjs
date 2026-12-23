// 收信程序整个目录一起进镜像（2026-12-23 起不再逐个文件列）。少一个文件，线上一启动就崩、所有邮件停收（2026-12-12 发生过），
// 所以这里从 poller.mjs 顺着 import 走一遍：每个文件都要在目录里、没被 .dockerignore 排除，用到的包都要在 package.json 里。
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const dir = new URL('./', import.meta.url);
assert.match(readFileSync(new URL('Dockerfile', dir), 'utf8'), /^COPY \. \.\/$/m, 'Dockerfile 要整个目录一起复制');
assert.deepEqual(readFileSync(new URL('.dockerignore', dir), 'utf8').split(/\r?\n/).filter(Boolean), ['node_modules', '*.test.mjs'], '.dockerignore 多排除一样东西，镜像里就少一样：先确认收信程序用不到，再改这里');
const packages = Object.keys(JSON.parse(readFileSync(new URL('package.json', dir), 'utf8')).dependencies);
const seen = new Set();
const walk = (url) => {
  if (seen.has(url.href)) return;
  seen.add(url.href);
  const file = url.href.slice(dir.href.length);
  assert.ok(url.href.startsWith(dir.href), `${url.href} 在 workers/gmail 外面，镜像里没有`);
  assert.ok(!file.endsWith('.test.mjs'), `${file} 是测试，不进镜像`);
  for (const [, from] of readFileSync(url, 'utf8').matchAll(/(?:^(?:import|export)\b[^'"]*?\bfrom\s+|^import\s+|\bimport\(\s*)['"]([^'"]+)['"]/gm)) {
    if (from.startsWith('node:')) continue;
    if (!from.startsWith('.')) {
      assert.ok(packages.some((p) => from === p || from.startsWith(`${p}/`)), `${file} 用到的包 ${from} 不在 workers/gmail/package.json 里`);
      continue;
    }
    const next = new URL(from, url);
    assert.ok(existsSync(next), `${file} 引用了不存在的 ${from}`);
    walk(next);
  }
};
walk(new URL('poller.mjs', dir));
// 收信事务里不许用连接池 sql（max: 1，会死锁）。
{
  const src = readFileSync(new URL('./poller.mjs', import.meta.url), 'utf8');
  const body = src.slice(src.indexOf('async function saveMessage('), src.indexOf('\n}', src.indexOf('async function saveMessage(')));
  assert.ok(body.length > 1000);
  assert.doesNotMatch(body, /\bsql\s*[`(.]|\(sql\b|[{,]\s*sql\s*[,}]|\bdb:\s*sql\b/);
}
// 收信程序本身要能被解析：两个功能导出同名函数、都引进来，整个程序就起不来（2026-12-23 差点发生），单个功能的测试看不到。
execFileSync(process.execPath, ['--check', fileURLToPath(new URL('./poller.mjs', import.meta.url))], { stdio: 'pipe' });
console.log('dockerfile tests passed', seen.size);
