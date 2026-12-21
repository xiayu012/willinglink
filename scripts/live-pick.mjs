// 线上抽查要花钱：该问哪几题由这里定，不靠人记（jimmy 2026-12-21：“愿意花钱，只是想要这个钱花得很值当”）。
// 起因：充值后几小时里，测试把整套题问了 355 次，约 1.6 美元，大多数题跟那次改动没有关系。
// 规则：
//   1. AI 的代码、资料、写信模块都没变，上次又过了的题，不再问。
//   2. 变了：上次没过的、从没过的必问；其余只抽最久没问的 3 题。要全问加 ALL=1。
//   3. 点名的题照问。所有抽查脚本合起来一天最多 0.5 美元；确实要超，加 OVER=1（先问过 jimmy）。
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

export const DAY_CAP_USD = 0.5;
export const SAMPLE = 3;
const FILE = path.join(os.homedir(), '.config', 'fretgone', 'live-checks.json');
const PARTS = ['lib/fretgone/brain', 'lib/fretgone/open', 'lib/fretgone/features', 'workers/gmail'];

const load = (file) => {
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch {
    return { cases: {}, spent: {} };
  }
};
const today = () => new Date().toLocaleDateString('en-CA', { timeZone: 'America/Los_Angeles' });
/** 线上跑的是 origin/main，所以看它的内容，不看本机改到一半的文件。 */
const liveVersion = () => createHash('sha256').update(PARTS.map((p) => execFileSync('git', ['rev-parse', `origin/main:${p}`], { encoding: 'utf8' }).trim()).join()).digest('hex').slice(0, 12);
const keyOf = (name, c) => `${name}:${c.id}:${createHash('sha256').update(JSON.stringify(c, (_, v) => (v instanceof RegExp ? String(v) : v))).digest('hex').slice(0, 8)}`;

/** @returns {{ run: any[], skipped: string[], done: (results: any[]) => void }} */
export function livePick(name, cases, { named = new Set(), all = Boolean(process.env.ALL), over = Boolean(process.env.OVER), file = FILE, version = liveVersion(), log = console.log } = {}) {
  const book = load(file);
  const spent = book.spent[today()] ?? 0;
  if (spent >= DAY_CAP_USD && !over) throw new Error(`Live checks already cost $${spent.toFixed(2)} today (cap $${DAY_CAP_USD}). Nothing was asked.`);
  const was = (c) => book.cases[keyOf(name, c)];
  let run;
  if (named.size) run = cases.filter((c) => named.has(c.id));
  else if (all) run = cases;
  else {
    const open = cases.filter((c) => !was(c)?.ok);
    const stale = cases.filter((c) => was(c)?.ok && was(c).version !== version).sort((a, b) => was(a).at - was(b).at);
    run = [...open, ...stale.slice(0, SAMPLE)];
  }
  const skipped = cases.filter((c) => !run.includes(c)).map((c) => c.id);
  if (skipped.length) log(`not asked again: ${skipped.join(', ')} (ALL=1 asks everything)`);
  return {
    run,
    skipped,
    done(results) {
      const now = load(file);
      for (const r of results) {
        const c = cases.find((x) => x.id === r.id);
        if (c) now.cases[keyOf(name, c)] = { ok: !r.problem, version, at: Date.now() };
        now.spent[today()] = (now.spent[today()] ?? 0) + (r.cost ?? 0);
      }
      fs.mkdirSync(path.dirname(file), { recursive: true });
      fs.writeFileSync(file, JSON.stringify(now, null, 1));
      log(`live checks today: $${(now.spent[today()] ?? 0).toFixed(3)} of $${DAY_CAP_USD}`);
    },
  };
}
