import { openPage } from "@/workers/gmail/brain.mjs";

// 有的州法网站从我们的服务器连不上，每次干等 10 秒（2026-12-21 实测：俄亥俄官网一次回答里连等两回）。
// 4 秒没有任何回应就算连不上；连不上的网站记 15 分钟，这期间不再试，直接叫它换来源。已经开始回应的大页面照常读完。
const NO_ANSWER_MS = 4_000;
const FORGET_MS = 15 * 60_000;
const dead = new Map<string, number>();
const SILENT = "That site does not answer from here. Do not try it again; use another source, or go on with what you have.";

/** 第一个回应来之前只等 4 秒；回应开始后用原来的总时限。 */
async function impatient(input: string | URL | Request, init: RequestInit = {}) {
  const early = new AbortController();
  const timer = setTimeout(() => early.abort(), NO_ANSWER_MS);
  try {
    return await fetch(input, { ...init, signal: init.signal ? AbortSignal.any([init.signal, early.signal]) : early.signal });
  } finally {
    clearTimeout(timer);
  }
}

export async function openPageFast(url: string, fromChar = 0, request: typeof fetch = impatient as typeof fetch, now = Date.now): Promise<string> {
  let host = "";
  try {
    host = new URL(url).hostname;
  } catch {}
  if (host && now() - (dead.get(host) ?? Number.NEGATIVE_INFINITY) < FORGET_MS) return SILENT;
  try {
    return await openPage(url, fromChar, request);
  } catch {
    if (host) dead.set(host, now());
    return SILENT;
  }
}
