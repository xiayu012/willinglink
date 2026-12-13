// 收信程序里写错 / 用了作用域外的名字，语法检查发现不了，单元测试也不跑 poller.mjs：
// 2026-12-13 线上出过 "intakeKey is not defined"，邮件提问一直没人回。用类型检查器只看"找不到这个名字"。
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const dir = fileURLToPath(new URL('./', import.meta.url));
const tsc = fileURLToPath(new URL('../../node_modules/typescript/bin/tsc', import.meta.url));
const files = readdirSync(dir).filter(f => f.endsWith('.mjs') && !f.endsWith('.test.mjs')).map(f => dir + f);
let out = '';
try {
  execFileSync(process.execPath, [tsc, '--noEmit', '--allowJs', '--checkJs', '--skipLibCheck', '--module', 'nodenext', '--moduleResolution', 'nodenext', '--target', 'es2023', ...files], { encoding: 'utf8', stdio: 'pipe' });
} catch (e) {
  out = `${e.stdout || ''}${e.stderr || ''}`;
}
const missing = out.split('\n').filter(l => /error TS(2304|2552|18004):/.test(l));
assert.deepEqual(missing, []);
console.log('name tests passed', files.length);
