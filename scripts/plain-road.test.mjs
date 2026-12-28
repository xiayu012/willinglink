// 真接口走一遍“它写什么他就收到什么”（plain-road-route.ts）。替身只许在 scripts 里用，所以测试放在这里。
import { execFileSync } from 'node:child_process';

const out = execFileSync(process.execPath, ['--import', 'tsx', '--test', 'scripts/plain-road-route.ts'], { cwd: new URL('..', import.meta.url), encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
if (!/^ℹ fail 0$/m.test(out) || !/^ℹ pass [1-9]/m.test(out)) throw new Error(out.slice(-3000));
console.log('ok plain road');
