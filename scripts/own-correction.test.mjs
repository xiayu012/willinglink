// 真接口走一遍“同一个 AI 自己改一次”（own-correction-route.ts）。替身只许在 scripts 里用，所以测试放在这里。
import { execFileSync } from 'node:child_process';

const out = execFileSync(process.execPath, ['--import', 'tsx', '--test', 'scripts/own-correction-route.ts'], { cwd: new URL('..', import.meta.url), encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
if (!/^ℹ fail 0$/m.test(out) || !/^ℹ pass [1-9]/m.test(out)) throw new Error(out.slice(-3000));
console.log('ok own correction');
