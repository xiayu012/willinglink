// 尺子：只凭卡上的格子查 when.ts 和 paths.ts，代码会给哪些步，和读帖记下的步骤比。
// 用法：npx tsx lib/fretgone/card/measure.ts <导出.json> [缺步输出.json]
// 导出是帖子库里合格的卡（post_chain_check why_is_verbatim 且非 redo），每行一帖：
// post_id|who|other|decides|direction|matter|stage|clock|state|housing|money|together|has|[also|]wheel>to;...
// 两种口径：默认是功能表加路（代码手里有的全部）；加 --cart 只算功能表 featuresFor 给得出的东西（能放进购物车的），
// 路上写了、购物车给不出的步（拍照等）不算。注意线上购物车现在不读卡（它看原话），两种都是“接上读卡以后能给什么”。
// 只比“对外的动作”（写给谁、发各户、开会、机关、法院、拍照、认领）；读文件、查法条、计时不比。
import fs from "node:fs";
import { CARD_HAS, checkCard, type Card } from "@/lib/fretgone/card/card";
import { forksFor } from "@/lib/fretgone/card/forks";
import { pathFor } from "@/lib/fretgone/card/paths";
import { featuresFor } from "@/lib/fretgone/card/when";

const CART = process.argv.includes("--cart");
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
  ...to(["homes"], "ask-owners", "group-action", "petition", "board-seats", "set-monthly-dues", "special-assessment-vote", "amendment", "amendment-vote", "owner-contact", "board-snow-plan"),
  ...to(["claims"], "who-handles"),
  ...to(["court"], "court-records", "injunctive-relief", "urgent-stop", "harassment-order", "end-receivership"),
  ...to(["gov"], "public-records", "report-hazard", "county-complaints", "binding-order"),
  ...to(["other"], "contractor", "contractor-bill", "shop-insurance", "compare-bids", "vendor-refund", "before-you-buy", "bought-before-assessment"),
  ...to(["other", "gov"], "tow-notice"),
  ...to(["them", "other"], "contest-lien", "resale-docs"),
};
const STEP: Record<string, K[]> = { "take-photos": ["evidence"], "ask-in-writing": ["them"], court: ["court"], "ask-for-the-rule": ["them"], "answer-what-they-sent": ["them"], chase: ["them"], outside: ["gov", "meet"], "written-again": ["them"], "internal-resolution": ["meet", "them"], "ask-every-home": ["homes"], "take-back": ["them"], "call-meeting": ["homes", "meet"], "each-side-claims": ["claims"], "ask-neighbors": ["homes", "neighbor"], "joint-letter": ["homes", "them"], "get-the-rules": ["them"], "collect-homes": ["homes", "meet"], "watch-count": ["claims"], challenge: ["them"] };

function plan(c: Card) {
  const first = new Set<K>(), all = new Set<K>();
  const feats = featuresFor(c);
  feats.forEach((f, i) => { for (const k of FEATURE[f] ?? (["them"] as K[])) { all.add(k); if (i === 0) first.add(k); } });
  let firstFork = true;
  for (const f of CART ? [] : forksFor(c)) {
    const p = pathFor(f.id); if (!p) continue;
    const seen = new Set<string>(); const todo = [p.start(c)];
    while (todo.length) {
      const id = todo.pop()!; if (seen.has(id)) continue; seen.add(id);
      const s = p.steps.find((x) => x.id === id)!;
      for (const k of STEP[id]) all.add(k);
      if (s.done) todo.push(s.done); if (s.ignored) todo.push(s.ignored);
    }
    // 路从拍照起的，紧接着那封信也算第一步：照片是动笔前顺手做的，先写后写都不算走错。
    if (firstFork) { const at = p.start(c); for (const id of at === "take-photos" ? [at, p.steps.find((x) => x.id === at)!.done!] : [at]) for (const k of STEP[id]) first.add(k); }
    firstFork = false;
  }
  return { first, all };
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
  const p = plan(c);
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
console.log("groups", top.length);
for (const r of top.slice(0, 20)) console.log(r.posts.length, r.situation, "→", r.missing, "(第一步就错", r.wrongFirst, ")");
if (process.argv[3] && !CART) fs.writeFileSync(process.argv[3], JSON.stringify(top.slice(0, 20).map((r) => ({ situation: r.situation, missing: r.missing, posts: r.posts.length, wrong_first: r.wrongFirst, sample: r.posts.slice(0, 5) }))));
