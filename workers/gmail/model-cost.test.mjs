// 贵模型的闸（jimmy 2026-12-15："怕你开发着开发着用了很贵的那个 AI"）。
// 网站代码里出现贵模型就不让过。要用贵的，先问 jimmy，再把那个文件记进 ALLOWED 并写上他哪天同意的。
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

const EXPENSIVE = /claude-(sonnet|opus|fable)|claude-[\d.]+-(sonnet|opus)|openai\/gpt-5(?![\w.]*-(mini|nano))|gemini-[\w.]*-pro|sonar-(pro|deep|reasoning)/i;
// 模板自带的聊天模型可选清单，不是我们后台在调。
// 网站 AI 的主模型：jimmy 2026-12-26 “彻底换成sonnet”“全面改用 Sonnet”，只准写在 engine.ts 这一处。
const ALLOWED = new Set(['lib/ai/models.ts', 'lib/fretgone/brain/engine.ts']);

const walk = (dir) => readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
  const p = `${dir}/${e.name}`;
  if (e.isDirectory()) return ['node_modules', '.next', 'evals'].includes(e.name) ? [] : walk(p);
  return /\.(mjs|cjs|js|ts|tsx)$/.test(e.name) && !/\.test\./.test(e.name) ? [p] : [];
});

const hits = ['app', 'lib', 'workers', 'components'].flatMap(walk)
  .filter((f) => !ALLOWED.has(f))
  .flatMap((f) => readFileSync(join(process.cwd(), f), 'utf8').split('\n')
    .map((line, i) => [`${f}:${i + 1}`, line.trim()])
    .filter(([, line]) => !/^(\/\/|\*|\/\*)/.test(line) && EXPENSIVE.test(line)));
assert.deepEqual(hits, [], '用了贵模型：换成便宜的（gpt-4.1-mini / gemini flash-lite / deepseek flash），要用贵的先问 jimmy');
console.log('model cost test passed');
