// 法条扫描里所有花钱的模型调用都从这里走 scripts/paid-batch.mjs（2026-12-21 jimmy：从表层现象想到根本的通用规则，写成代码）。
// 这里只补扫描自己的三件事：
//  1. 缓存放在 out/paid（PAID_BATCH_DIR 可改）：out 目录会加密存回 lawdb-data，下一次跑还认得。
//  2. 一次扫描（run_topic.sh 设 LAW_SWEEP_RUN_AT）里所有批次合起来不超过 LAW_SWEEP_MAX_USD（不设就不限，2026-12-21 jimmy 去掉上限）：
//     每批开工时用账本算出这次扫描已经花了多少，剩下的才是这批的上限。
//  3. 考题从 topics.json 的 exam 来：yes 是读过原文、确有条文的辖区（值是条号里一定会出现的数字），no 是读过整部法、确实没有的辖区。
// 点名重问：REDO=州名,州名（没有“全部重来”的开关）。
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { paidBatch, Stop } from '../paid-batch.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
export const DIR = process.env.PAID_BATCH_DIR || path.join(HERE, 'out', 'paid');
const RUN_AT = process.env.LAW_SWEEP_RUN_AT || new Date().toISOString();
// 2026-12-21 jimmy：去掉所有花钱上限（“花光了就自动停下来”），网关没钱时 401/402 全停。想给某次扫描设上限时才设 LAW_SWEEP_MAX_USD。
const MAX = process.env.LAW_SWEEP_MAX_USD ? Number(process.env.LAW_SWEEP_MAX_USD) : Infinity;
export const REDO = (process.env.REDO || '').split(',').map((s) => s.trim()).filter(Boolean);

/** 这次扫描已经花掉的钱（账本里 RUN_AT 之后的记录）。 */
export function spent() {
  let usd = 0;
  try {
    for (const l of fs.readFileSync(path.join(DIR, 'ledger.jsonl'), 'utf8').split('\n')) {
      if (!l.trim()) continue;
      const x = JSON.parse(l);
      if (x.at >= RUN_AT) usd += Number(x.usd) || 0;
    }
  } catch {}
  return usd;
}

/** @param {any} topic topics.json 里的一项 */
export function examOf(topic) {
  const e = topic.exam || {};
  return { yes: e.yes || {}, no: e.no || [] };
}

/**
 * 跑一批；网关没钱、考题没过、超上限都在这里停下整个进程（退出码 3），已问到的答案都已落盘。
 * @param {Parameters<typeof paidBatch>[0]} o
 */
export async function batch(o) {
  try {
    return await paidBatch({ dir: DIR, maxUsd: MAX === Infinity ? Infinity : Math.max(0, Math.floor((MAX - spent()) * 1000) / 1000), concurrency: 16, ...o, redo: [...(o.redo || []), ...REDO] });
  } catch (e) {
    if (e instanceof Stop) {
      console.error('STOP: ' + e.message);
      process.exit(3);
    }
    throw e;
  }
}
