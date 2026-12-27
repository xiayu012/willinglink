// 替身只能给测试用：网站代码永远不许引到它。
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

const root = new URL('..', import.meta.url);
const files = execFileSync('git', ['ls-files', 'app', 'lib', 'workers', 'components', 'proxy.ts', 'instrumentation.ts'], { cwd: root, encoding: 'utf8' })
  .split('\n').filter((f) => /\.(ts|tsx|mjs|js|cjs)$/.test(f));
assert.ok(files.length > 100, 'git ls-files found too little');
const bad = files.filter((f) => /['"`][^'"`\n]*stand-in\/[^'"`\n]*['"`]/.test(readFileSync(new URL(f, root), 'utf8')));
assert.deepEqual(bad, [], 'app code must never reach scripts/stand-in');
console.log('ok stand-in is unreachable from the site');
