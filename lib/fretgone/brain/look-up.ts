// 它查东西只用这一只手：我们自己的几样并排查，按固定顺序摆给它，不够才上网（jimmy 2026-12-27：“把知识列一个优先级”，
// 自己的 HOA 资料要摆在显眼处）。这里不写新搜索，全是叫原来的那几样（brain.ts、levers/find.ts），条号把关也就照旧认。
import { stateNamed } from "./states";

export const LOOK_UP = { type: "function" as const, function: { name: "look_up", description: "Look something up: first in our own library about homeowner associations (documents, law, what has worked), then on the web.", parameters: { type: "object", properties: { question: { type: "string" } }, required: ["question"] } } };
/** 这几样收进 look_up，不再单独摆给它。open_page 留着。 */
export const FOLDED = /^(read_sample_documents|read_law|find_lever|state_office|search_web)$/;
/** 只有网上才有的：某个机关、地址、电话、公司、新闻。 */
const ONLY_ONLINE = /\b(?:agency|department|office|address|phone|contact|company|news|website|online|hours|portal)\b/i;

type Use = (name: string, args: Record<string, unknown>) => Promise<unknown>;
type Got = Record<string, unknown>;
const short = (x: unknown, n: number) => (typeof x === "string" ? x : JSON.stringify(x) ?? "").slice(0, n);
const list = (x: unknown) => (Array.isArray(x) ? x : []);
const quietly = (work: Promise<unknown>) => work.then((x) => (x ?? {}) as Got).catch((): Got => ({ error: "that did not work" }));

/** said：他自己说过的话（认州只认这个和问题里写的）。use：brain.ts 的工具。ways：翻招（levers/connect.ts leverHand）。 */
export async function lookUp(question: string, { said, use, ways }: { said: string; use: Use; ways?: (want: string) => Promise<Got> }): Promise<string> {
  const q = question.trim().slice(0, 600);
  if (!q) return "say what you want to know";
  const asked = stateNamed(q), told = stateNamed(said);
  const named = asked.length === 1 ? asked[0] : told.length === 1 ? told[0] : "";
  const state = named.replace(/\b[a-z]/g, (c) => c.toUpperCase()).replace(/\bOf\b/, "of");
  const [samples, law, office, found] = await Promise.all([
    quietly(use("read_sample_documents", { state, question: q })),
    quietly(use("read_law", { state, question: q, legal_wording: q })),
    state ? quietly(use("state_office", { state })) : Promise.resolve({} as Got),
    ways ? quietly(ways(q)) : Promise.resolve({} as Got),
  ]);
  const docs = list(samples.passages).slice(0, 3).map((p) => short(p, 800));
  const reading = short(law.reading ?? "", 3000), passages = [...list(law.passages)].slice(0, reading ? 1 : 3).map((p) => short(p, 900));
  const officeSays = office.error || !state || !Object.keys(office).length ? "" : short(office, 900);
  // 依据只在读过原文时给。
  const levers = list(found.levers).slice(0, 3).map((raw) => {
    const l = raw as { text?: string; how?: string; risk?: string; law?: { read?: boolean; cite?: string; url?: string; note?: string } };
    return [`- ${l.text}`, l.how ? `  How: ${l.how}` : "", l.risk ? `  Risk: ${l.risk}` : "", l.law?.read && l.law.cite ? `  Basis: ${l.law.cite} ${l.law.url ?? ""} ${l.law.note ?? ""}` : ""].filter(Boolean).join("\n").slice(0, 700);
  });
  const hasLaw = Boolean(reading || passages.length);
  const parts = [
    `## What communities like theirs usually have in their governing documents\nOther communities' documents, not this person's; keep them out of letters.\n${docs.length ? docs.join("\n---\n") : "Nothing found."}`,
    `## The law${state ? ` in ${state}` : ""}\n${state ? "" : "Which state they are in is not known yet; anything here is federal.\n"}${[reading, ...passages, ...list(law.sources).map(String), officeSays ? `State office for owners' complaints: ${officeSays}` : ""].filter(Boolean).join("\n") || "Nothing found."}`,
    `## Ways that worked out before\n${levers.length && !found.weak ? levers.join("\n") : levers.length ? `Only loose matches:\n${levers.join("\n")}` : "Nothing found."}`,
  ];
  if (ONLY_ONLINE.test(q) || (!docs.length && !hasLaw && (!levers.length || found.weak))) {
    let web = await quietly(use("search_web", { query: state && !asked.length ? `${q} (${state})` : q }));
    // brain.ts 头一回可能只把我们读过的笔记递回来；再叫一次才真上网。
    if (web.notSearchedYet) web = await quietly(use("search_web", { query: q }));
    const out = (web.result ?? web) as Got;
    parts.push(`## The web\n${out.found ? `Not checked by us.\n${short(out.found, 3000)}\n${list(out.sources).join("\n")}` : "The web search did not return anything."}`);
  }
  return parts.join("\n\n").slice(0, 12_000);
}
