// 收信程序只打包 Dockerfile 里列出的文件：少列一个，线上一启动就崩、所有邮件停收（2026-12-12 发生过）。
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const dir = new URL('./', import.meta.url);
const copied = new Set([...readFileSync(new URL('Dockerfile', dir), 'utf8').matchAll(/^COPY (\S+\.mjs) /gm)].map(m => m[1]));
const seen = new Set();
const walk = (file) => {
  if (seen.has(file)) return;
  seen.add(file);
  assert.ok(copied.has(file), `Dockerfile 少了 COPY ${file}`);
  for (const m of readFileSync(new URL(file, dir), 'utf8').matchAll(/(?:from\s+|import\(\s*)['"]\.\/([^'"]+\.mjs)['"]/g)) {
    assert.ok(existsSync(new URL(m[1], dir)), `${file} 引用了不存在的 ${m[1]}`);
    walk(m[1]);
  }
};
walk('poller.mjs');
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
