// 实验（2026-12-24 电脑串派）：“瘦到底”。一帖先全由代码备好一小页，小模型只在这一页上回答，不给任何工具。不接线上。
// 一页里的东西都由代码得到，没有人手挑、没有按帖子写的提示：
//   1 情况卡：线上现有的填卡那一步（card/fill.ts，它用的小模型照旧）。再按卡上的事由填第二张小表（下面的 TABLES），同一个小模型，只给格子名和选项。
//   2 功能：线上 talk() 原样跑一遍（引擎换成空壳），拿它购物车的前三样，再并上卡和路点名的（cardcart）。
//     每样只给名字、一句简介、这封信要对方做的几条（从 draftLetter 实际拼出的信里摘，摘不出两条就给全信，哪个短给哪个）、内行卡的 avoid。
//     信的栏位（哪道门、为什么、有没有通知过……）先照接线表 WIRES 从卡和小表接，接不上的让同一个小模型照功能现成的栏位清单填，信才按这个情形拼得出来。
//     州先认帖子里点名的，认不出用卡上那一格；都没有就在卡上写 state=unknown，用空信样。
//   3 法条：上面那些信里实际写进去的带条号的句子，全部照取、去重。帖子问到法律而这些里未必答得上的，固定加一行“没读过条文”。
//   指路句：线上回话后由代码追加的那些（怎么查路归谁等），加上按帖子原文认的书面要记录那一句。
//   4 知识句：said-facts.ts / situations.mjs 现成的那些，认出哪条给哪条。
// 帖子原文跟这一页分开放在用户消息里（没有问题本身没法答）。
// 跑法（要网关钥匙）：AI_GATEWAY_API_KEY=… npx tsx scripts/slim-ideal.ts [帖子编号…]
//   MODEL=回答用的模型（默认 Haiku；备好的页按代码版本存着，换模型答的是同一页）  POSTS=帖子文件  OUT_DIR=结果目录。回答那一次走 paid-batch.mjs（先考三题、答过的存盘、网关拒绝全停），并发 5。
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { paidBatch } from "./paid-batch.mjs";
import { draftLetter, letterShape, talk, type BrainState } from "@/lib/fretgone/brain/brain";
import { fillCard } from "@/lib/fretgone/card/fill";
import { pickFeatures } from "@/lib/fretgone/brain/picker";
import { gateway } from "@/lib/fretgone/brain/gateway";
import { stateCode } from "@/lib/fretgone/brain/law-search";
import { recordsHandoff } from "@/lib/fretgone/brain/obtain";
import { ALL_FEATURES, manifestById } from "@/lib/fretgone/features/registry";
import { CARDS } from "@/lib/fretgone/open/guide-cards";
import { stateNamed } from "@/lib/fretgone/brain/states";
import { isRenter } from "@/lib/fretgone/features/home-kind";
import { approvalSaid, askedSaid, closingSaid, collectorSaid, evidenceSaid, paidSaid, reachedSaid } from "@/lib/fretgone/features/said-facts";
import { APPROVAL, ASKED_LINE, CLOSING_LINE, COLLECTOR_LINE, EVIDENCE_LINE, PAID, REACHED_LINE, RENTER } from "@/workers/gmail/situations.mjs";
import { MEETING_STATES } from "@/workers/gmail/special-meeting-states.mjs";

const HAIKU = "anthropic/claude-haiku-5.5";
const MODEL = process.env.MODEL || HAIKU;
/** 和网站测试请求能换的那几个一样（app/api/open/brain/route.ts），加上默认的 Haiku。 */
const ALLOWED = /^(anthropic\/claude-(sonnet|opus)-5(\.\d)?|openai\/gpt-6(\.\d)?-(sol|terra|luna))$/;
/** 给回答模型的全部指示。只在这个实验里用，线上没有任何地方读它。 */
export const INSTRUCTION = `You help the person who wrote the post, and you are on their side. Use only the sheet and the post. Do not state law, deadlines or amounts that are not in them.
Reply with JSON only: {"answer": "what to tell them, in their language, short", "recommend": ["feature ids from the sheet, best first"], "ask": "at most one question about their situation or wishes, or empty"}`;

// 第二层小表：格子和选项照抄帖子库 post_fact.facts 里实际在用的（2026-12-24 查的），只要有固定选项的格子。
// 库里只有漏水那一类有专门的栏位，其它事由用各堆通用的那几格；表里没有的事由只用第一层的卡。
const YES_NO = ["yes", "no", "unknown"];
const HOA = ["accepted", "partially_accepts", "denies", "slow_or_ignores", "no_contact_yet", "unknown"];
const COMMON = { hoa_position: HOA, written_notice_given: YES_NO, process_defect_alleged: ["no_notice", "no_hearing", "no_evidence", "no_written_response", "none", "unknown"] };
const REPAIR = {
  water_source: ["common_pipe_or_roof", "exterior_envelope", "ground_drainage", "hoa_contractor_work", "neighbor_unit", "own_unit_pipe_or_appliance", "sewer_shared", "unknown"],
  repair_status: ["not_started", "in_progress_stalled", "stopped_leak", "done_cost_dispute", "unknown"],
  insurance: ["hoa_claim", "neighbor_claim", "own_claim_open", "own_claim_denied", "no_claim", "unknown"],
  damage_location: ["own_unit", "neighbor_unit", "common_area", "exterior_property", "vehicle", "none_yet", "unknown"],
  blamed: ["hoa", "manager", "contractor", "neighbor", "self", "nobody", "unknown"],
  poster_being_charged: YES_NO,
  mold_or_health_risk: YES_NO,
  written_notice_given: YES_NO,
  hoa_position: HOA,
};
const RECORDS = ["financial_records", "governing_documents", "meeting_minutes", "contracts", "insurance_policy", "membership_list", "other", "unknown"];
export const TABLES: Record<string, Record<string, string[]>> = {
  repair_or_maintenance_responsibility: REPAIR,
  insurance: REPAIR,
  rules_fines_or_selective_enforcement: { ...COMMON, poster_being_charged: YES_NO },
  dues_billing_or_late_fees: { ...COMMON, poster_being_charged: YES_NO },
  special_assessment_or_reserves: { ...COMMON, poster_being_charged: YES_NO },
  records_or_financial_transparency: { ...COMMON, records_involved: RECORDS },
  architectural_fence_landscape: COMMON,
  governing_documents_or_amendment: COMMON,
  board_meetings_elections_or_votes: COMMON,
  // 被停的是哪一样出入（卡上的事由没有门禁这一项，线上卡的选项没动）。
  parking_or_towing: { ...COMMON, access_or_entry: ["door", "garage", "mail", "amenities", "permit", "none", "unknown"] },
  management_company: COMMON,
  legal_action_or_lawyer: COMMON,
  board_misconduct_or_conflict_of_interest: COMMON,
  noise_or_neighbor_conduct: COMMON,
};

export async function fillDetail(post: string, matters: string[], { call = gateway } = {}): Promise<{ detail: Record<string, string> | null; usd: number }> {
  const cells: Record<string, string[]> = Object.assign({}, ...matters.map((m) => TABLES[m] ?? {}));
  if (!Object.keys(cells).length) return { detail: {}, usd: 0 };
  const tool = { type: "function", function: { name: "fill_form", description: "Fill this form.", parameters: { type: "object", properties: Object.fromEntries(Object.entries(cells).map(([k, v]) => [k, { type: "string", enum: v }])), required: Object.keys(cells) } } };
  const got = await call({ system: "", note: "", messages: [{ role: "user", content: post.slice(-6000) }], tools: [tool], toolChoice: "fill_form", timeout: 20_000, maxTokens: 1500 });
  try {
    const raw = JSON.parse(got?.message.tool_calls?.[0]?.function.arguments ?? "null");
    // 不在选项里的、认不出的不上页。
    return { detail: Object.fromEntries(Object.entries(cells).filter(([k, v]) => v.includes(raw[k]) && raw[k] !== "unknown").map(([k]) => [k, raw[k]])), usd: got?.usd ?? 0 };
  } catch {
    return { detail: null, usd: got?.usd ?? 0 };
  }
}

/** 一封信里要对方做事的句子。 */
const ASKS = /^\s*(?:\d+[.)]|[-•])\s+|\bplease\b|\bI (?:ask|request|am asking|demand)\b|^\s*(?:Send|Give|Tell|Show|Provide|Confirm|Correct|Remove|Repair|Stop|Put)\b/i;
const CITES = /§|\bsection \d|\b(?:MCL|NRS|ORS|RCW|HRS|A\.R\.S\.|C\.R\.S\.)\s?\d/i;
// “Fla. Stat. §”“Va. Code §”这些缩写后面不断句。
const ABBR = "Or|Me|Gov|Tit|Ala|Ariz|Ark|Cal|Colo|Conn|Del|Fla|Ga|Haw|Ill|Ind|Kan|Ky|La|Md|Mass|Mich|Minn|Miss|Mo|Mont|Neb|Nev|Okla|Pa|Tenn|Tex|Va|Vt|Wash|Wis|Wyo|Stat|Ann|Rev|Gen|Civ|Code|No|St|Bus|Prop|Corp|Veh|Comp|Sec|Art|Ch|vs?|[A-Z]";
export const sentences = (line: string) => line.split(new RegExp(`(?<!\\b(?:${ABBR}))\\.\\s+(?=[A-Z(])`)).map((s, i, all) => (i < all.length - 1 ? `${s}.` : s).trim()).filter(Boolean);
const LEGAL_QUESTION = /\b(?:legal|illegal|lawful|law|statute|rights?|allowed to|can (?:they|the (?:hoa|board|association)))\b[^.!?]*\?/i;

// 接线表：卡和第二层小表里的哪一格取哪个值 → 哪个功能的哪个栏位取什么值。to 为 "*" 是凡有这个栏位的功能。
export const WIRES: { cell: string; is: string; to: string; set: Record<string, unknown> }[] = [
  { cell: "housing", is: "condo", to: "*", set: { condo: true } },
  ...["door", "garage", "mail", "amenities", "permit"].map((v) => ({ cell: "access_or_entry", is: v, to: "access-cutoff", set: { what: [v] } })),
  { cell: "stage", is: "asked_no_answer", to: "written-answer", set: { silent: true } },
  { cell: "hoa_position", is: "slow_or_ignores", to: "written-answer", set: { silent: true } },
  { cell: "mold_or_health_risk", is: "yes", to: "repair", set: { urgent: true } },
  { cell: "clock", is: "danger_now", to: "repair", set: { urgent: true } },
];
export const wired = (id: string, cells: Record<string, string>) => {
  const has = new Set((manifestById(id)?.fields ?? []).map((f) => f.key));
  return Object.assign({}, ...WIRES.filter((w) => cells[w.cell] === w.is && (w.to === "*" || w.to === id)).map((w) => Object.fromEntries(Object.entries(w.set).filter(([k]) => has.has(k))))) as Record<string, unknown>;
};

/** 接线表没接上的栏位：针对这封信让小模型填它自己的栏位。栏位清单用功能里现成的（about、选项原样给），不另写说明。 */
export async function fillFields(post: string, id: string, done: Record<string, unknown>, { call = gateway } = {}): Promise<{ fields: Record<string, unknown> | null; usd: number }> {
  const props: Record<string, unknown> = {};
  for (const f of manifestById(id)?.fields ?? []) {
    // 州另有来路；称呼落款那几格不影响信里要什么。
    if (f.kind === "state" || ["name", "hoaName", "home"].includes(f.key) || f.key in done) continue;
    const description = ("about" in f && f.about) || f.label;
    props[f.key] = f.kind === "check" ? { type: "boolean", description } : f.kind === "choice" ? { type: "string", description, enum: f.options.map((o) => o.id) } : f.kind === "choices" ? { type: "array", description, items: { type: "string", enum: f.options.map((o) => o.id) } } : { type: "string", description };
  }
  if (!Object.keys(props).length) return { fields: {}, usd: 0 };
  const tool = { type: "function", function: { name: "fill_form", description: "Fill this form.", parameters: { type: "object", properties: props } } };
  const got = await call({ system: "", note: "", messages: [{ role: "user", content: post.slice(-6000) }], tools: [tool], toolChoice: "fill_form", timeout: 30_000, maxTokens: 2000 });
  try {
    const raw = JSON.parse(got?.message.tool_calls?.[0]?.function.arguments ?? "null") as Record<string, unknown>;
    return { fields: Object.fromEntries(Object.entries(raw).filter(([k, v]) => k in props && v !== false && v !== "" && v != null && !(Array.isArray(v) && !v.length))), usd: got?.usd ?? 0 };
  } catch {
    return { fields: null, usd: got?.usd ?? 0 };
  }
}

/** 知识句：他话里认得出的，或卡上的格子说的（正则漏掉的说法，卡常认得出）。句子全是信里现成的那几句；钱数、日期这类卡上没有的只认原话。 */
export function knowledge(post: string, cards: { who?: string; has?: readonly string[] }[]): string[] {
  const has = new Set(cards.flatMap((c) => c.has ?? []));
  const paid = paidSaid(post), closing = closingSaid(post), reached = reachedSaid(post), asked = askedSaid(post), collector = collectorSaid(post);
  const evidence = evidenceSaid(post) || [has.has("photos") ? "photos" : "", has.has("emails") ? "the emails" : ""].filter(Boolean).join(" and ");
  return [
    isRenter(post) || cards.some((c) => c.who === "tenant") ? RENTER.who : "",
    paid ? PAID.posted(paid) : "",
    closing ? CLOSING_LINE.text(closing) : "",
    reached ? REACHED_LINE.text(reached) : "",
    approvalSaid(post) || has.has("approval_on_paper") ? APPROVAL.held : "",
    asked ? ASKED_LINE.text(asked) : "",
    evidence ? EVIDENCE_LINE.text(evidence) : "",
    collector ? COLLECTOR_LINE.text(collector) : "",
  ].filter(Boolean);
}

type Hooks = { pick?: typeof pickFeatures; fill?: typeof fillCard; detail?: typeof fillDetail; boxes?: typeof fillFields };
export async function buildPage(post: string, { pick = pickFeatures, fill = fillCard, detail = fillDetail, boxes = fillFields }: Hooks = {}) {
  let card: Awaited<ReturnType<typeof fillCard>> | undefined;
  const reply = await talk(undefined, post, {
    channel: "web",
    pick,
    fill: async (...args) => (card = await fill(...args)),
    engine: async () => ({ text: "ok", usd: 0, timing: {} }) as never,
  });
  if (!reply) throw new Error("talk() gave nothing");
  const ids = [...new Set([...(reply.offers ?? []).slice(0, 3).map((o) => o.id), ...(card?.now ?? [])])];
  const named = stateNamed(post);
  const coded = card?.cards?.map((c) => (c as { state?: string }).state).find((c) => c && c !== "unknown" && c !== "other");
  const state = (named.length === 1 ? MEETING_STATES.find((s) => s.toLowerCase() === named[0]) : undefined) ?? (coded ? MEETING_STATES.find((s) => stateCode(s) === coded) : undefined);
  const second = await detail(post, (card?.cards ?? []).map((c) => c.matter));
  // 第一张卡和第二层小表的格子合在一起接线。
  const cells = { ...(card?.cards?.[0] as unknown as Record<string, string> | undefined), ...second.detail };
  const ticked: Record<string, Record<string, unknown>> = {};
  let boxUsd = 0;
  let boxFailed = false;
  await Promise.all(ids.map(async (id) => {
    const done = wired(id, cells);
    const more = await boxes(post, id, done);
    boxUsd += more.usd;
    boxFailed ||= more.fields === null;
    ticked[id] = { ...more.fields, ...done };
  }));

  const blocks: string[] = [];
  const law: string[] = [];
  const used: { id: string; title: string; what: string }[] = [];
  const skipped: string[] = [];
  for (const id of ids) {
    const f = ALL_FEATURES.find((x) => x.id === id);
    if (!f) continue;
    const box = { messages: [{ role: "user", content: post }], drafts: [] } as unknown as BrainState;
    const got = draftLetter(box, id, { ...ticked[id], ...(state ? { state } : {}) }, "web") as { error?: string };
    // 代码里的闸说这一样不适合他：不放进页。
    if (got.error) {
      skipped.push(`${id}: ${got.error}`);
      continue;
    }
    // 州不知道、这封信又随州变：用空信样，带空格的行不要。
    const shape = (letterShape(id, "") as { letterShape?: string }).letterShape ?? "";
    const body = box.drafts.at(-1)?.body ?? shape.split("\n").filter((l) => !l.includes("«")).join("\n");
    const lines = body.split("\n").map((l) => l.trim()).filter(Boolean);
    const cites = lines.flatMap(sentences).filter((s) => CITES.test(s));
    law.push(...cites.filter((s) => !law.some((l) => l.endsWith(s))).map((s) => `[${id}] ${s}`));
    // 带条号的句子另列在法条那一栏，这里不重复。
    const rest = lines.map((l) => cites.reduce((t, c) => t.replace(c, ""), l).trim()).filter(Boolean);
    const asks = rest.filter((l) => ASKS.test(l));
    const full = rest.join("\n");
    const letter = !body ? "" : asks.length >= 2 && asks.join("\n").length < full.length ? `Its letter asks:\n${asks.join("\n")}` : `Its letter:\n${full}`;
    const avoid = CARDS[id]?.avoid ?? "";
    used.push({ id, title: f.title, what: f.what });
    blocks.push([`### ${id}: ${f.title}`, sentences(f.what)[0] ?? "", letter, avoid ? `Not for: ${avoid}` : ""].filter(Boolean).join("\n"));
  }

  const detailText = Object.entries(second.detail ?? {}).map(([k, v]) => `${k}=${v}`).join("; ");

  // 指路句：线上回话写完后代码往后追加的那些（空壳回话 "ok" 后面多出来的就是），加上按帖子原文认的“记录可以书面要”。
  const paths = [...new Set([reply.text.replace(/^ok\s*/, "").trim(), recordsHandoff(post, { theirs: post, earlier: [], drafted: [] })?.line].filter(Boolean))];
  const know = knowledge(post, card?.cards ?? []);
  const cardText = (card?.cards ?? []).map((c) => Object.entries(c).map(([k, v]) => [k, Array.isArray(v) ? v.join(",") : v]).filter(([, v]) => v && v !== "unknown" && v !== "none").map(([k, v]) => `${k}=${v}`).join("; ")).join("\n");
  const page = [
    `## Situation card\n${cardText || "(none)"}${state ? "" : "\nstate=unknown"}${detailText ? `\n${detailText}` : ""}`,
    `## What we can do (recommend only from these)\n${blocks.join("\n\n") || "(none)"}`,
    `## Law in those letters\n${[...new Set(law)].join("\n") || "(none)"}${LEGAL_QUESTION.test(post) ? "\nOn any other legal point they ask about: we have not read the provision." : ""}`,
    know.length ? `## Facts they said\n${know.join("\n")}` : "",
    paths.length ? `## How they can find out\n${paths.join("\n")}` : "",
  ].filter(Boolean).join("\n\n");
  return { page, used, skipped, state: state ?? "", steps: reply.steps.filter((s) => !s.startsWith("card:")), card: card?.cards ?? [], detail: second.detail ?? {}, fields: ticked, usd: reply.usd + second.usd + boxUsd, whole: reply.whole && second.detail !== null && !boxFailed };
}

export const request = (page: string, post: string) => ({ model: MODEL, max_tokens: MODEL === HAIKU ? 1500 : 4000, messages: [{ role: "system", content: INSTRUCTION }, { role: "user", content: `${page}\n\n## The post\n${post}` }] });

export const parse = (text: string) => {
  try {
    const j = JSON.parse(text.slice(text.indexOf("{"), text.lastIndexOf("}") + 1));
    return { answer: String(j.answer ?? ""), recommend: (Array.isArray(j.recommend) ? j.recommend : []).map(String), ask: String(j.ask ?? "") };
  } catch {
    return { answer: text, recommend: [] as string[], ask: "" };
  }
};

/** 和 card-default/model-live/run.py 读帖的洗法一样，几组结果问的才是同一段话。 */
const clean = (r: { title: string; body: string }) => {
  const b = r.body.replace(/\[([^\]]*)\]\([^)]*\)/g, "$1").replace(/https?:\/\/\S+/g, "").replaceAll("&#x200B;", "").replaceAll("---", "");
  return `${r.title}\n\n${b.trim().replace(/^\s*(hello|hi|hey|howdy)\b[^\n.!,]{0,20}[,.!]+\s*/i, "")}`.slice(0, 6000);
};

async function main() {
  const posts = process.env.POSTS || "/mnt/project-files/card-default/routes4/materials/posts.json";
  if (MODEL !== HAIKU && !ALLOWED.test(MODEL)) throw new Error(`MODEL 不在名单里：${MODEL}`);
  const out = process.env.OUT_DIR || `/mnt/project-files/card-default/model-live/${MODEL.match(/haiku|sonnet|opus|sol|terra|luna/)?.[0]}-ideal`;
  const only = process.argv.slice(2);
  const rows = (JSON.parse(fs.readFileSync(posts, "utf8")) as { id: string; title: string; body: string }[]).filter((r) => !only.length || only.includes(r.id));
  // 备好的页按代码版本存：代码没变不重问挑功能和填卡。
  const head = execFileSync("git", ["rev-parse", "--short", "HEAD"], { encoding: "utf8" }).trim();
  const store = path.join(".paid-batch", "slim-ideal", head);
  fs.mkdirSync(store, { recursive: true });
  fs.mkdirSync(out, { recursive: true });

  type Item = Awaited<ReturnType<typeof buildPage>> & { id: string; post: string; seconds: number };
  const items: Item[] = [];
  const queue = [...rows];
  await Promise.all(Array.from({ length: 5 }, async () => {
    for (let r = queue.shift(); r; r = queue.shift()) {
      const file = path.join(store, `${r.id}.json`);
      if (fs.existsSync(file)) {
        items.push(JSON.parse(fs.readFileSync(file, "utf8")));
        continue;
      }
      const began = Date.now();
      const post = clean(r);
      const item = { id: r.id, post, ...(await buildPage(post)), seconds: (Date.now() - began) / 1000 };
      // 挑功能那一步没成的不存，重跑时补。
      if (item.whole) fs.writeFileSync(file, JSON.stringify(item));
      items.push(item);
    }
  }));

  // 网关回的用量只在当场拿得到：记下来，和结果一起写。
  const seen = new Map<string, { prompt_tokens?: number }>();
  const timed = new Map<string, number>();
  const spy: typeof fetch = async (url, init) => {
    const began = Date.now();
    const res = await fetch(url, init);
    if (String(url).endsWith("/chat/completions") && res.ok) {
      const j = await res.clone().json();
      seen.set(String(init?.body), j.usage ?? {});
      timed.set(String(init?.body), (Date.now() - began) / 1000);
    }
    return res;
  };
  // 考题：三张很小的假页，答得出才放全量。
  const sheet = (blocks: string) => `## What we can do (recommend only from these)\n${blocks}`;
  const two = sheet("### repair: Get it repaired\nAsk the association to repair what it is responsible for.\n\n### records: Get the records\nAsk the association for its records.");
  const exam = [
    { item: { id: "exam-repair", page: two, post: "The shared roof above my condo is leaking. I want the association to fix it." }, want: "repair", ok: (t: string) => parse(t).recommend[0] === "repair" },
    { item: { id: "exam-records", page: two, post: "I want to see the association's financial records and contracts." }, want: "records", ok: (t: string) => parse(t).recommend[0] === "records" },
    { item: { id: "exam-none", page: sheet("(none)"), post: "What is a good recipe for banana bread?" }, want: "none", ok: (t: string) => !parse(t).recommend.length },
  ];
  const { answers, usd, failed } = await paidBatch({ name: "slim-ideal", items, id: (x: { id: string }) => x.id, body: (x: { page: string; post: string }) => request(x.page, x.post), exam, concurrency: 5, request: spy });

  let tokens = 0;
  for (const x of items) {
    const text = answers[x.id];
    if (!text) continue;
    const said = parse(text);
    const key = JSON.stringify(request(x.page, x.post));
    const file = path.join(out, `${x.id}.json`);
    const old = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, "utf8")) : {};
    const inputTokens = seen.get(key)?.prompt_tokens ?? old.inputTokens ?? null;
    // 页本身多少 token：网关只报整个请求的，页按它占的字数折算。
    const pageTokens = inputTokens ? Math.round((inputTokens * x.page.length) / (x.page.length + x.post.length + INSTRUCTION.length)) : null;
    tokens += pageTokens ?? 0;
    fs.writeFileSync(file, JSON.stringify({
      model: MODEL,
      ok: !!said.answer,
      seconds: { page: x.seconds, answer: timed.get(key) ?? old.seconds?.answer ?? null },
      inputTokens,
      pageTokens,
      cart: x.used,
      recommend: said.recommend.filter((id: string) => x.used.some((u) => u.id === id)),
      offSheet: said.recommend.filter((id: string) => !x.used.some((u) => u.id === id)),
      reply: said.answer,
      ask: said.ask,
      card: x.card,
      detail: x.detail,
      fields: x.fields,
      page: x.page,
      skipped: x.skipped,
      steps: x.steps,
    }, null, 1));
  }
  console.log(`写到 ${out}：${Object.keys(answers).length} 帖，没答上 ${failed.length}，页平均 ${Math.round(tokens / (Object.keys(answers).length || 1))} token；备页 $${items.reduce((n, x) => n + x.usd, 0).toFixed(3)}，回答 $${usd.toFixed(3)}`);
}

if (process.argv[1]?.endsWith("slim-ideal.ts")) main().catch((e) => { console.error(e instanceof Error ? e.message : e); process.exit(1); });
