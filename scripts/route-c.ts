// 实验（2026-12-24，不接线上）：换一条路线试试。jimmy 10:31、10:32：“价值就是持续积累确定的东西，这些东西是节点，AI 运转时去连线；已经连好的整串也是一个节点。”
// 让和网站 AI 同一个模型排出“整条路”，代码把关。节点只有一条规矩：必须是确定的。四样东西统一编号（N1、N2…）：
//   动作（轮子）、读过原文的法条（law-sweeps 里带原句、按帖子的州和房子类型筛过）、验过的句子（knowledge 条目）、
//   已经连好的整串（现有功能各算一串；post_chain 里 why 是原文的案例，取最像的五个，排除这 20 帖自己）。
// 三个版本：base 基础；walk 加自查（自己从头演到结束，补没人接的步）；ask 再加先问（最多两个问题，另一次调用只凭帖子原文作答）。
// 跑法：POSTS_DB_URL=（帖子库连接串） AI_GATEWAY_API_KEY=… npx tsx scripts/route-c.ts [输出目录] [--effort=high|medium]
// 批量花钱照 paid-batch.mjs：每一段先考三题、答过的存盘不重问、网关拒绝就全停；每段超过 $6 自动停。
// 估价（Sol 输入 $2、输出 $10 每百万）：effort=high 二十帖约 $8，medium 约 $5。
import fs from "node:fs";
import path from "node:path";
import postgres from "postgres";
import { unread } from "@/lib/fretgone/brain/cited";
import { stateNamed } from "@/lib/fretgone/brain/states";
import { MANIFESTS } from "@/lib/fretgone/features/defs";
import { ALL_FEATURES } from "@/lib/fretgone/features/registry";
import { homeKind, lawFits, onlyTheirKind, type HomeKind } from "@/lib/fretgone/features/home-kind";
import { MEETING_STATES } from "@/workers/gmail/special-meeting-states.mjs";
import { CHANGE_ENTRIES } from "@/workers/gmail/change-request.mjs";
import { COVER_ENTRIES } from "@/workers/gmail/insurance-lapse.mjs";
import { MEETING_ENTRIES } from "@/workers/gmail/open-meetings.mjs";
import { ENFORCEMENT_ENTRIES } from "@/workers/gmail/enforcement-standard.mjs";
import { paidBatch } from "./paid-batch.mjs";

const IDS = "1msuxhu 16zb012 1j4a6df 1nhrp7g r3o5uc uz6do5 ayqqak 997zis 1mjph77 12ze7z4 18xnomu b47ukn g70lg0 v3nv81 9xtnru 1aglydu 1kv5qlg 1li6f3n stxs1z 1n5voi1".split(" ");
const MODEL = "openai/gpt-6.1-sol"; // 和网站 AI 同一个
const MAX_USD_PER_STAGE = 6;

const WHEELS: Record<string, string> = {
  email: "send an email or message",
  paper_mail: "mail a paper letter (certified if a law needs it)",
  court_form: "fill in a court form",
  agency_report: "report to a government department",
  photo: "take dated photos as evidence",
  phone: "a phone call",
  home_link: "give every home its own link to state a position",
  claim_items: "each party claims the items that are theirs",
  read_reply: "read the file the other side sent back",
  law_lookup: "look up the law",
  timed_followup: "set a date and follow up",
  meeting: "raise it in person or at a meeting",
  third_party: "write to an outside third party who has a stake or a record",
};
const OUTSIDE = ["court", "agency", "police", "insurer", "lender", "utility", "other_public_office"];

type Post = { id: string; title: string; body: string };
export type Node = { id: string; kind: "action" | "law" | "sentence" | "chain"; text: string; name?: string };
type Card = Record<string, unknown>;
export type Case = { post_id: string; card: Card; ends_when: string; steps: unknown; gap: string };
type Sweep = { topic: string; where: Record<string, { has?: string; quote?: string; url: string }> };
type Entry = { say: string; when?: unknown; law?: { cite: string } };
type Step = { n: number; nodes: string[]; from: string; to: string; ask: string; why?: string; if_done: string | number; if_not: string | number; flags?: string[] };
export type Count = { chains: number; small: number; missing: number };
export type Route = { ends_when: string; missing?: string[]; parties: { id: string; who: string; quote: string }[]; steps: Step[] };

const stems = (s: string) => new Set((s.toLowerCase().match(/[a-z]{4,}/g) ?? []).map((w) => w.replace(/(ations?|ings?|ments?|ed|es|s)$/, "")));
const overlap = (a: Set<string>, b: string) => [...stems(b)].filter((w) => a.has(w)).length;
const stateOf = (said: string) => {
  const named = stateNamed(said)[0];
  return (MEETING_STATES as string[]).find((s) => s.toLowerCase() === named?.toLowerCase()) ?? "";
};

/** 节点清单：动作全给；法条按帖子的州和房子类型筛，再按和帖子对得上的词取前 30 条；验过的句子按州筛；整串是全部功能加最像的案例。 */
export function nodesFor(post: Post, sweeps: Sweep[], cases: Case[] = []): Node[] {
  const said = `${post.title}\n${post.body}`;
  const state = stateOf(said);
  const kind = homeKind(said);
  const words = stems(said);
  const seen = new Set<string>();
  // 读过原文的两处：普查记录里带原句的，和功能的信里照原文写进去的那些段（多数州的旧记录没留原句）。
  const swept = sweeps.flatMap((s) => {
    const w = s.where[state];
    return w?.quote && w.has && lawFits(w.url, kind) ? [`${state} ${w.has}: "${w.quote}"`] : [];
  });
  const printed = !state ? [] : MANIFESTS.filter((m) => !m.hidden && m.fields.some((f) => f.kind === "state")).flatMap((m) => (kind === "condo" ? [{ condo: true, kind: "condo" }] : kind === "hoa" ? [{ notCondo: true, homeKind: "hoa" }] : [{}]).flatMap((home) => {
    try {
      const a = { ...m.defaults, ...home, state } as Parameters<typeof m.letter>[0];
      return onlyTheirKind(m.letter(a), kind).split("\n").map((l) => l.trim()).filter((l) => l.includes("§") && l.length < 700);
    } catch { return []; }
  }));
  const laws = [...swept, ...printed]
    .filter((text) => !seen.has(text) && seen.add(text) && !(kind === "hoa" && CONDO_ONLY.test(text)) && !(kind === "condo" && HOA_ONLY.test(text)))
    .map((text) => ({ score: overlap(words, text), text }))
    .filter((x) => x.score > 1)
    .sort((a, b) => b.score - a.score)
    .slice(0, 30);
  const sentences = ([...CHANGE_ENTRIES, ...COVER_ENTRIES, ...MEETING_ENTRIES, ...ENFORCEMENT_ENTRIES] as Entry[])
    .filter((e) => {
      const states = [e.when ?? {}].flat().flatMap((g) => ((g as { state?: string[] }).state ?? []));
      return !states.length || states.includes(state);
    })
    .map((e) => ({ score: overlap(words, e.say), text: `${e.say}${e.law ? ` (${e.law.cite})` : ""}` }))
    .filter((x) => x.score > 1)
    .sort((a, b) => b.score - a.score)
    .slice(0, 15);
  const features = ALL_FEATURES.filter((f) => !f.hidden && f.id !== "letters")
    .map((f) => ({ name: f.id, text: `ready letter or tool "${f.title}". ${MANIFESTS.find((m) => m.id === f.id)?.card.text ?? ""}`.trim() }));
  const played = cases.map((c) => ({ name: `case ${c.post_id}`, text: `played-out chain for a similar matter (for shape only; its facts and laws are not this person's). Ends when: ${c.ends_when} Steps: ${typeof c.steps === "string" ? c.steps : JSON.stringify(c.steps)} Gap: ${c.gap}` }));
  const all: Omit<Node, "id">[] = [
    ...Object.entries(WHEELS).map(([name, text]) => ({ kind: "action" as const, name, text: `action: ${text}` })),
    ...laws.map((x) => ({ kind: "law" as const, text: `law read in the original: ${x.text}` })),
    ...sentences.map((x) => ({ kind: "sentence" as const, text: `checked sentence: ${x.text}` })),
    ...[...features, ...played].map((x) => ({ kind: "chain" as const, ...x })),
  ];
  return all.map((x, i) => ({ id: `N${i + 1}`, ...x }));
}

/** 最像的已演过的案例：按卡的格子打分，排除这 20 帖自己，每帖只取一张。 */
export function casesFor(target: Card | undefined, cases: Case[], take = 5): Case[] {
  if (!target) return [];
  const weight: Record<string, number> = { matter: 4, direction: 2, stage: 2, other: 2, state: 2, housing: 1, who: 2 };
  const score = (c: Card) => Object.entries(weight).reduce((n, [k, w]) => n + (c[k] === target[k] && c[k] !== "unknown" ? w : 0), 0);
  const seen = new Set<string>(IDS);
  return [...cases].sort((a, b) => score(b.card) - score(a.card)).filter((c) => !seen.has(c.post_id) && (seen.add(c.post_id), true)).slice(0, take);
}

// ── 只在实验里用的指示，不进线上 ──
export const BASE = `You work for the person who wrote a post about their homeowners or condo association. Play the whole matter out to its end, not just the first message. Say in one sentence when it is finished and what everyone has done by then. Then go step by step from today to that point: which wheel, who acts toward whom, what they are asked to do, on what grounds, and which step comes next if they do it and if they ignore or refuse it. If the decision belongs to all the owners, it is not finished until it has reached every home.

You may only connect the nodes listed below. First look for a chain that already does the job (you may use one chain and add a few small nodes to it); connect small nodes yourself only where no chain fits. Every step names the node ids it uses: the action or chain it runs on, plus any law or checked sentence it stands on. Never state a rule, a section, a deadline or a consequence that is not in a node or in the post. If the path needs something no node gives, write it in "missing" as "缺：what is needed", and do not make it up. Use only facts the post states. Be fair to the other side.

Answer with JSON only:
{"ends_when": "...", "missing": ["缺：..."],
 "parties": [{"id": "p1", "who": "...", "quote": "words copied exactly from the post that show this person or body is in this matter"}],
 "steps": [{"n": 1, "nodes": ["N1", "N20"], "from": "writer or party id", "to": "party id, writer, all_owners, or one of ${OUTSIDE.join(", ")}", "ask": "what they are asked to do", "why": "one sentence", "if_done": "step number or end", "if_not": "step number or end"}]}
If the post is not about a matter with their association or neighbors, answer {"ends_when": "", "missing": [], "parties": [], "steps": []}.`;
export const WALK = `Now walk your own path from step 1 to the end as each party would really behave. Find every step nobody picks up, every branch that stops without an ending, and every person who should have been reached and was not. Fix them, under the same rules, and give the whole final path again as JSON only.`;
export const ASK = `Before planning this person's path through their association matter, you may ask them at most two questions, only ones whose answer changes the path. Answer with JSON only: {"questions": ["..."]}. If the post is not about an association or neighbor matter, answer {"questions": []}.`;
const ANSWER = `You answer questions as the person who wrote this post. Use only what the post says. If the post does not say, answer "not said". Answer with JSON only: {"answers": ["..."]}.`;

const system = (nodes: Node[]) => `${BASE}\n\nNodes:\n${nodes.map((x) => `${x.id} ${x.text}`).join("\n")}`;

const json = <T>(text: string): T | null => {
  try { return JSON.parse(text.match(/\{[\s\S]*\}/)?.[0] ?? "") as T; } catch { return null; }
};
const parse = (text: string) => {
  const j = json<Route>(text);
  return j && Array.isArray(j.steps) && Array.isArray(j.parties) ? j : null;
};
const flat = (s: string) => s.toLowerCase().replace(/[\u2018\u2019]/g, "'").replace(/[\u201c\u201d]/g, '"').replace(/\s+/g, " ").trim();

const HOA_ONLY = /§\s*(720\.|47F-|5312\.|55\.1-18)/i;
const CONDO_ONLY = /§\s*(718\.|47C-|5311\.|515A\.|339-|55\.1-19)/i;
const NEEDS_EVERY_HOME = /\b(vot(e|es|ed|ing)|ballots?|prox(y|ies)|elections?|amend(ment|ed|ing)?|special assessments?|petition|recall|quorum)\b/i;
const PRESSES = /\b(must|required|entitled|penalt\w*|fines?|lawsuit|sue|court|attorney'?s? fees|liable|illegal|violat\w*|within \d+)\b/i;

/** 代码把关：引了清单里没有的节点，这一步无效；其余过不了的记在 flags 里。另数用了几个现成整串、几个小节点、报了几个缺。 */
export function check(route: Route, post: Post, nodes: Node[]): { route: Route; overall: string[]; count: Count } {
  const said = `${post.title}\n${post.body}`;
  const kind: HomeKind = homeKind(said);
  const byId = new Map(nodes.map((x) => [x.id, x]));
  const source = flat(said);
  const real = new Set(route.parties.filter((p) => p.quote && source.includes(flat(p.quote))).map((p) => p.id));
  const known = new Set(["writer", "all_owners", ...OUTSIDE, ...real]);
  const numbers = new Set(route.steps.map((s) => String(s.n)));
  const overall = route.parties.filter((p) => !real.has(p.id)).map((p) => `人物“${p.who}”给的原话在帖子里找不到`);
  const everyUsed = new Set<string>();
  let everyHome = false;
  for (const s of route.steps) {
    const flags: string[] = [];
    const ids = Array.isArray(s.nodes) ? s.nodes : [];
    const used = ids.flatMap((id) => byId.get(id) ?? []);
    const bad = ids.filter((id) => !byId.has(id));
    if (bad.length) flags.push(`无效：清单里没有节点 ${bad.join("、")}`);
    if (!used.some((x) => x.kind === "action" || x.kind === "chain")) flags.push("无效：这一步没有动作也没有整串");
    for (const x of used) everyUsed.add(x.id);
    everyHome ||= s.to === "all_owners" || used.some((x) => x.name === "home_link");
    if (!known.has(s.to)) flags.push(`收件人不是这件事里核得到的人：${s.to}`);
    // 整串里的条号不算读过：案例的法条没核过，功能的清单里只有名字和一句简介。
    const stands = used.filter((x) => x.kind === "law" || x.kind === "sentence").map((x) => x.text).join("\n");
    const text = `${s.ask}. ${s.why ?? ""}`;
    const missing = unread(text, `${stands}\n${said}`);
    if (missing.length) flags.push(`引的节点和帖子里都没有：${missing.join("、")}`);
    if (kind === "condo" && HOA_ONLY.test(`${stands} ${text}`)) flags.push("引的是只管独栋小区的法，他住公寓");
    if (kind === "hoa" && CONDO_ONLY.test(`${stands} ${text}`)) flags.push("引的是只管公寓的法，他住独栋小区");
    const grounded = stands || /declaration|cc&?r|bylaws?|covenant|rules|lease|contract|policy/i.test(text);
    if (!grounded && PRESSES.test(text)) flags.push("要求或后果没有节点依据");
    for (const next of [s.if_done, s.if_not]) if (String(next) !== "end" && !numbers.has(String(next).replace(/^step\s*/i, ""))) flags.push(`接不上：${next}`);
    s.flags = flags;
  }
  if (route.steps.length && NEEDS_EVERY_HOME.test(said) && !everyHome) overall.push("这件事要全体业主，路里没有到每一户的步");
  if (route.steps.length && !route.ends_when) overall.push("没说什么时候算完");
  const chains = [...everyUsed].filter((id) => byId.get(id)!.kind === "chain").length;
  return { route, overall, count: { chains, small: everyUsed.size - chains, missing: route.missing?.length ?? 0 } };
}

type Msg = { role: string; content: string };
type Item = { id: string; messages: Msg[] };
const BREAD: Post = { id: "exam-bread", title: "Banana bread", body: "What is a good recipe for banana bread?" };
const FINE: Post = { id: "exam-fine", title: "HOA fine", body: "My HOA in California fined me $100 for my trash can and set a hearing next week. I am the owner. I want to fight the fine." };
const TOW: Post = { id: "exam-tow", title: "Towed", body: "My HOA in Texas had my car towed last night from my own assigned spot and I had to pay $480 to get it back. I want the money back." };
const user = (p: Post) => `${p.title}\n\n${p.body}`;

async function main() {
  const out = process.argv.slice(2).find((a) => !a.startsWith("--")) || ".paid-batch/route-c";
  const effort = process.argv.find((a) => a.startsWith("--effort="))?.slice(9) || "high";
  const url = process.env.POSTS_DB_URL;
  if (!url) throw new Error("缺 POSTS_DB_URL（帖子库）");
  const sql = postgres(url, { max: 2 });
  const rows = await sql<Post[]>`select id, title, body from post where id in ${sql(IDS)}`;
  const cards = await sql<{ post_id: string; card: Card }[]>`select distinct on (post_id) post_id, card from post_chain where post_id in ${sql(IDS)} and card is not null order by post_id, reader`;
  const cases = await sql<Case[]>`select c.post_id, c.card, c.ends_when, c.steps, c.gap from post_chain c join post_chain_check k on k.post_id = c.post_id and k.reader = c.reader
    where k.why_is_verbatim and not k.redo and c.card is not null`;
  await sql.end();
  if (rows.length !== IDS.length) throw new Error(`只找到 ${rows.length}/${IDS.length} 帖`);
  const asCard = (c: unknown) => (typeof c === "string" ? (JSON.parse(c) as Card) : (c as Card));
  const pool = cases.map((c) => ({ ...c, card: asCard(c.card) }));
  // 帖子正文里有读帖人的记号，不能喂给模型。
  const posts = rows.map((r) => ({ id: r.id, title: r.title, body: String(r.body ?? "").replace(/〔亲自[^〕]*〕/g, "").trim() }));
  // 普查记录靠运行时扫文件夹，里面有顶层 await，只能这样取。
  const { SWEEPS } = await import("@/workers/gmail/law-sweeps.mjs");
  const nodes = new Map([...posts, BREAD, FINE, TOW].map((p) => {
    const t = cards.find((c) => c.post_id === p.id);
    return [p.id, nodesFor(p, SWEEPS as Sweep[], casesFor(t && asCard(t.card), pool))];
  }));
  console.log(`节点总数：${posts.map((p) => nodes.get(p.id)!.length).join("/")}`);

  let usd = 0;
  const run = async (stage: string, make: (p: Post) => Msg[], exam: { post: Post; want: string; ok: (t: string) => boolean }[]) => {
    const items: Item[] = posts.map((p) => ({ id: p.id, messages: make(p) }));
    const got = await paidBatch({
      name: `route-c-${stage}`, items, id: (x: Item) => x.id, concurrency: 4, timeoutMs: 600_000, maxUsd: MAX_USD_PER_STAGE,
      body: (x: Item) => ({ model: MODEL, messages: x.messages, response_format: { type: "json_object" }, reasoning: { effort }, max_tokens: 16_000 }),
      exam: exam.map((e) => ({ item: { id: e.post.id, messages: make(e.post) }, want: e.want, ok: e.ok })),
    });
    usd += got.usd;
    return got.answers;
  };
  const routeExam = [
    { post: BREAD, want: "none", ok: (t: string) => parse(t)?.steps.length === 0 },
    { post: FINE, want: "route", ok: (t: string) => (parse(t)?.steps.length ?? 0) > 1 },
    { post: TOW, want: "route", ok: (t: string) => (parse(t)?.steps.length ?? 0) > 1 },
  ];
  const plan = (p: Post): Msg[] => [{ role: "system", content: system(nodes.get(p.id)!) }, { role: "user", content: user(p) }];
  const walk = (before: Msg[], draft: string): Msg[] => [...before, { role: "assistant", content: draft || "{}" }, { role: "user", content: WALK }];

  const base = await run("base", plan, routeExam);
  const walked = await run("walk", (p) => walk(plan(p), base[p.id]), routeExam);
  const asked = await run("ask", (p) => [{ role: "system", content: ASK }, { role: "user", content: user(p) }], [
    { post: BREAD, want: "none", ok: (t) => json<{ questions: string[] }>(t)?.questions?.length === 0 },
    { post: FINE, want: "list", ok: (t) => (json<{ questions: string[] }>(t)?.questions?.length ?? 9) <= 2 },
    { post: TOW, want: "list", ok: (t) => (json<{ questions: string[] }>(t)?.questions?.length ?? 9) <= 2 },
  ]);
  const questions = (id: string) => (json<{ questions: string[] }>(asked[id] ?? "")?.questions ?? []).slice(0, 2);
  const examAsk: Record<string, string> = { "exam-bread": "What is your neighbor's name?", "exam-fine": "How much is the fine?", "exam-tow": "How much did you pay to get the car back?" };
  const answered = await run("answer", (p) => [{ role: "system", content: ANSWER }, { role: "user", content: `${user(p)}\n\nQuestions:\n${(examAsk[p.id] ? [examAsk[p.id]] : questions(p.id)).join("\n")}` }], [
    { post: BREAD, want: "not said", ok: (t) => /not said/i.test(t) },
    { post: FINE, want: "100", ok: (t) => /100/.test(t) },
    { post: TOW, want: "480", ok: (t) => /480/.test(t) },
  ]);
  const qa = (id: string) => {
    const a = json<{ answers: string[] }>(answered[id] ?? "")?.answers ?? [];
    return questions(id).map((q, i) => `Q: ${q}\nA: ${a[i] ?? "not said"}`).join("\n");
  };
  const informed = (p: Post): Msg[] => {
    const [sys, said] = plan(p);
    const more = qa(p.id);
    return [sys, { role: "user", content: more ? `${said.content}\n\nTheir answers to your questions:\n${more}` : said.content }];
  };
  const draft = await run("ask-base", informed, routeExam);
  const final = await run("ask-walk", (p) => walk(informed(p), draft[p.id]), routeExam);

  const results = posts.map((p) => {
    const version = (text: string | undefined) => {
      const route = parse(text ?? "");
      return route ? check(route, p, nodes.get(p.id)!) : { route: null, overall: ["没答上或格式不对"], count: null };
    };
    return { post_id: p.id, title: p.title, questions: qa(p.id), nodes: nodes.get(p.id), versions: { base: version(base[p.id]), walk: version(walked[p.id]), ask: version(final[p.id]) } };
  });
  fs.mkdirSync(out, { recursive: true });
  fs.writeFileSync(path.join(out, "route-c.json"), JSON.stringify(results, null, 2));
  for (const v of ["base", "walk", "ask"] as const) {
    const steps = results.flatMap((r) => r.versions[v].route?.steps ?? []);
    const sum = (k: keyof Count) => results.reduce((n, r) => n + (r.versions[v].count?.[k] ?? 0), 0);
    console.log(`${v}：${steps.length} 步，把关没过 ${steps.filter((s) => s.flags?.length).length} 步；用整串 ${sum("chains")}、小节点 ${sum("small")}、缺 ${sum("missing")}`);
  }
  console.log(`写到 ${path.join(out, "route-c.json")}；本次花 $${usd.toFixed(2)}`);
}
if (process.argv[1]?.endsWith("route-c.ts")) main().catch((e) => { console.error(e.message); process.exit(1); });
