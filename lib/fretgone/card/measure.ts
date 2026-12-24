// 尺子：只凭卡上的格子查 when.ts 和 paths.ts，代码会给哪些步，和读帖记下的步骤比。
// 用法：npx tsx lib/fretgone/card/measure.ts <导出.json> [缺步输出.json]
// 导出是帖子库里合格的卡（post_chain_check why_is_verbatim 且非 redo），每行一帖：
// post_id|who|other|decides|direction|matter|stage|clock|state|housing|money|together|has|[also|]wheel>to;...
// 代码给哪些步，只问 cart.ts 的 cartFor（以后读卡的购物车调的同一个函数）：现在放进车里的算第一步，之后几步算后面。
// 只比“对外的动作”（写给谁、发各户、开会、机关、法院、拍照、认领）；读文件、查法条、计时不比。
import fs from "node:fs";
import { CARD_HAS, checkCard, type Card } from "@/lib/fretgone/card/card";
import { cartFor, splitCart } from "@/lib/fretgone/card/cart";
import { manifestById } from "@/lib/fretgone/features/registry";
import { nextSteps } from "@/workers/gmail/escalation.mjs";

const raw = JSON.parse(fs.readFileSync(process.argv[2], "utf8")).data.rows[0].d as string;
type K = "them" | "neighbor" | "homes" | "meet" | "gov" | "court" | "evidence" | "claims" | "other";
const NAME: Record<K, string> = { them: "写给董事会或物业", neighbor: "写给某个邻居", homes: "发到各户（表态、联名、征集）", meet: "开会、听证或当面", gov: "找政府机关", court: "律师或法院", evidence: "拍照取证", claims: "几方逐项认领", other: "写给第三方（房东、商家、保险、开发商等）" };
function toKind(to: string, who: string): K | null {
  if (/^自己|^业主自|^日历/.test(to)) return null;
  if (/董事|board|协会|物业|会长|manage|年会|听证|委员会|管理公司|associ|^ARC|archit|审图|审查/i.test(to)) return "them";
  if (/邻居|neighb/i.test(to)) return "neighbor";
  if (/各户|全体|all_ow|每户|每一|其他业|住户/.test(to) || (who === "board_member" && /业主|owner/i.test(to))) return "homes";
  if (/agency|警|县|政府|州/i.test(to)) return "gov";
  if (/律师|法院|court|小额/i.test(to)) return "court";
  if (/业主|^owner/i.test(to)) return null;
  return "other";
}
function kind(wheel: string, to: string, who: string): K | null {
  if (/^(发信|寄纸质信|打电话|问|挂号留底|调记录)$/.test(wheel)) return toKind(to, who) ?? (wheel === "调记录" ? "them" : null);
  if (/当面或开会|开会|调解/.test(wheel)) return "meet";
  if (/表态|征集签名|联名|联署|^签名$|收集表|投票|邻居沟通|公布|计票/.test(wheel)) return "homes";
  if (/政府|机关/.test(wheel)) return "gov";
  if (/法院|起诉/.test(wheel)) return "court";
  if (wheel === "拍照取证") return "evidence";
  if (wheel === "各方逐项认领") return "claims";
  return null; // 读文件、查法条、计时、记录：写信时代码自己做，或是系统步骤，不比
}
const to = (k: K[], ...ids: string[]) => Object.fromEntries(ids.map((id) => [id, k]));
const FEATURE: Record<string, K[]> = {
  ...to(["neighbor"], "neighbor-rules", "neighbor-letter", "neighbor-leak", "two-home-repair", "encroachment", "board-violation-notice", "entry-request"),
  ...to(["homes"], "ask-owners", "group-action", "board-seats", "set-monthly-dues", "special-assessment-vote", "amendment", "amendment-vote", "owner-contact", "board-snow-plan", "every-home-note"),
  ...to(["claims"], "who-handles"),
  ...to(["homes", "meet"], "petition"),
  ...to(["meet", "them"], "idr"),
  ...to(["meet", "gov"], "adr"),
  ...to(["evidence"], "inspection", "photo-log"),
  ...to(["other"], "third-party-note"),
  ...to(["court"], "court-records", "injunctive-relief", "urgent-stop", "harassment-order", "end-receivership"),
  ...to(["gov"], "public-records", "report-hazard", "county-complaints", "binding-order"),
  ...to(["other"], "contractor", "contractor-bill", "shop-insurance", "compare-bids", "vendor-refund", "before-you-buy", "bought-before-assessment"),
  ...to(["other", "gov"], "tow-notice"),
  ...to(["them", "other"], "contest-lien", "resale-docs"),
};

const reach = (f: string): K[] => FEATURE[f] ?? ["them"];
// 信寄出后系统自己会递出的步（到期没回时发给业主的那封邮件里写着的），后面的步按这个也算对上。
// 只数邮件里真写了的：第二封（写给对方、要求排进议程）和附带的步骤。
const PAGE_PUSH: Record<string, K[]> = {
  "group-action": ["them", "meet", "homes"], "neighbor-rules": ["them", "meet", "homes"], // 页面上给董事会那封带跟进
  "court-records": ["them", "court", "homes"], "fine-dispute": ["them", "meet"], // 各自的时钟：最后通知和起诉材料；跟进信和听证提醒
  "third-party-note": ["other", "them"],
};
function push(f: string): K[] {
  if (PAGE_PUSH[f]) return PAGE_PUSH[f];
  const m = manifestById(f);
  if (!m) return [];
  const state = m.fields.find((x) => x.kind === "state");
  const a = { ...m.defaults, ...(state && state.kind === "state" ? { state: state.states[0] } : {}) };
  const watch = typeof m.watch === "function" ? m.watch(a) : m.watch !== false;
  if (!watch) return [];
  if (watch === "group") return ["homes"];
  if (watch === "remind") return [...reach(f), "them"];
  const subject = typeof m.subject === "string" ? m.subject : m.subject(a, "");
  return ["them", "meet", "homes", ...(/court/i.test(nextSteps(subject, "x", "g").join("\n")) ? (["court"] as K[]) : [])];
}
// CARTS=某文件.json（{帖子编号: [功能编号]}）：不问 cartFor，改量这份现成的车（scripts/pick-compare.ts 量老办法用）。
const carts: Record<string, string[]> | null = process.env.CARTS ? JSON.parse(fs.readFileSync(process.env.CARTS, "utf8")) : null;
function plan(c: Card, post: string) {
  // SPLIT=1（和 CARTS 一起）：分工，主要那一样听 CARTS 里的第一名，卡只往上加信以外的步。SPLIT=fill 再用挑功能的第二、三名补空位。
  const picked = carts?.[post] ?? [];
  const mine = () => { const s = splitCart(picked, cartFor(c).now); return process.env.SPLIT === "fill" ? [...new Set([...s, ...picked])].slice(0, 3) : s; };
  const cart = carts ? { now: process.env.SPLIT ? mine() : picked.slice(0, 3), later: [] } : cartFor(c);
  // LIVE=1：线上真实口径，购物车里只有 now 那几样（later 现在没有地方递出来），加信寄出后系统自己递的步。
  const items = process.env.LIVE ? cart.now : [...cart.now, ...cart.later];
  return { items, first: new Set(cart.now.flatMap(reach)), all: new Set(items.flatMap((f) => [...reach(f), ...push(f)])) };
}
// 读帖人写格子时不完全照选项写，同义的归回来；仍认不出的卡不计。
const SAME: Record<string, Record<string, string>> = {
  direction: { i_want: "i_demand_of_them", they_want_from_me: "they_demand_of_me" },
  together: { neighbors: "few_neighbors", solo: "alone", board: "other" },
  money: { medium: "small", unknown: "none" },
  other: { management_company: "manager", owner: "neighbor" },
  clock: { soon: "their_deadline_on_me" },
  housing: { sfh: "planned_community" },
  matter: { noise_smoke_or_neighbor_conflict: "noise_or_neighbor_conduct", neighbor_noise: "noise_or_neighbor_conduct", assessment: "dues_billing_or_late_fees", dues_fees_assessments_or_collections: "dues_billing_or_late_fees", records: "records_or_financial_transparency", board_elections_or_removal: "board_meetings_elections_or_votes", reserves: "special_assessment_or_reserves" },
};
const HAS: Record<string, string> = { notice: "written_notice", ccrs: "governing_docs", ccr: "governing_docs", bylaws: "governing_docs", budget: "governing_docs", correspondence: "emails", video: "photos" };
const fix = (cell: string, v: string) => SAME[cell]?.[v] ?? v;
const n = { total: 0, invalid: 0, noSteps: 0, full: 0, later: 0, wrong: 0, nothing: 0 };
const put = { items: 0, right: 0, cards: 0 };
const miss = new Map<string, { posts: string[]; situation: string; missing: string; wrongFirst: number }>();
for (const line of raw.split("\n")) {
  const parts = line.split("|"); const [post, who, other, decides, direction, matter, stage, clock, state, housing, money, together, has] = parts; const also = parts.length >= 15 ? parts[13] : ""; const steps = parts.at(-1);
  n.total++;
  const things = (has || "none").split(",").map((h) => HAS[h] ?? h).filter((h) => (CARD_HAS as readonly string[]).includes(h));
  const got = checkCard({ who, other: fix("other", other), decides, direction: fix("direction", direction), matter: fix("matter", matter), stage, clock: fix("clock", clock), state: state || "unknown", housing: fix("housing", housing), money: fix("money", money), together: fix("together", together), has: things.length > 1 ? things.filter((h) => h !== "none") : things.length ? things : ["none"], also: also ? also.split(",").map((x) => fix("other", x)) : [] });
  if (!got.card) { n.invalid++; continue; }
  const c = got.card;
  const want: K[] = [];
  for (const s of (steps ?? "").split(";")) { const [w, to = ""] = s.split(">"); const k = kind(w, to, who); if (k && want.at(-1) !== k) want.push(k); }
  if (!want.length) { n.noSteps++; continue; }
  const p = plan(c, post);
  // 第四个数：放进车的每一样，它写给的那一类对象读帖的路里有没有。只按大类比，读帖记的步骤里没有功能名。
  put.items += p.items.length; put.cards++; put.right += p.items.filter((f) => reach(f).some((k) => want.includes(k))).length;
  if (!p.all.size) n.nothing++;
  const firstOk = p.first.has(want[0]);
  const gap = !firstOk ? want[0] : want.find((k) => !p.all.has(k));
  if (!firstOk) n.wrong++; else if (gap) n.later++; else n.full++;
  if (!gap) continue;
  const stageGroup = stage === "nothing_sent" ? "还没发过" : stage === "asked_no_answer" || stage === "refused" ? "问过没回或被拒" : stage === "formal_notice_received" || stage === "hearing_set" ? "收到正式通知" : stage === "lien_or_suit" ? "已到留置或官司" : "其他阶段";
  const situation = [who === "board_member" || who === "manager" ? "董事或经理" : "住户", c.matter, c.direction, stageGroup].join(" / ");
  const key = `${situation}→${gap}`;
  const row = miss.get(key) ?? { posts: [], situation, missing: NAME[gap], wrongFirst: 0 };
  row.posts.push(post); if (!firstOk) row.wrongFirst++;
  miss.set(key, row);
}
const top = [...miss.values()].sort((a, b) => b.posts.length - a.posts.length);
const used = n.full + n.later + n.wrong;
console.log(n, "used", used, "full", (100 * n.full / used).toFixed(1), "later", (100 * n.later / used).toFixed(1), "wrong", (100 * n.wrong / used).toFixed(1), "nothing", (100 * n.nothing / used).toFixed(1));
console.log("放对的比例", (100 * put.right / put.items).toFixed(1), "平均放几样", (put.items / put.cards).toFixed(2));
console.log("groups", top.length);
for (const r of top.slice(0, 20)) console.log(r.posts.length, r.situation, "→", r.missing, "(第一步就错", r.wrongFirst, ")");
if (process.argv[3]) fs.writeFileSync(process.argv[3], JSON.stringify(top.slice(0, 20).map((r) => ({ situation: r.situation, missing: r.missing, posts: r.posts.length, wrong_first: r.wrongFirst, sample: r.posts.slice(0, 5) }))));
