import "../../../scripts/fresh-feature-index.mjs";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { POWERS } from "@/workers/gmail/owner-powers.mjs";
import { formById } from "@/lib/fretgone/open/form-chat";
import { LISTED, LISTED_BY_ID, MANIFEST_BY_ID, MANIFESTS } from "./defs";
import { formOf } from "./page-forms";
import { ALL_FEATURES, catalog, toForm } from "./registry";

const FEATURES = catalog();

// 说明书的规矩由这里把关：加功能的人只要让这个测试过，导购、聊天、首页、埋点就都接上了。
const dir = path.join(__dirname, "defs");
const files = fs.readdirSync(dir).filter((f) => f.endsWith(".ts") && f !== "index.ts");

// 1) 名单是程序扫文件夹生成的（scripts/gen-feature-index.mjs）：第一行已重新生成过，名单和文件一一对应
assert.deepEqual([...Object.keys(MANIFEST_BY_ID), ...Object.keys(LISTED_BY_ID)].sort(), files.map((f) => f.slice(0, -3)).sort());
for (const [id, f] of Object.entries(LISTED_BY_ID)) assert.equal(f.id, id, `the list key ${id} must be the feature's own id`);
for (const [id, m] of Object.entries(MANIFEST_BY_ID)) assert.equal(m.id, id, `the list key ${id} must be the manifest's own id`);

const ids = new Set<string>();
for (const m of MANIFESTS) {
  // 2) 编号：小写字母和连字符，不重复
  assert.match(m.id, /^[a-z][a-z-]{2,40}$/, m.id);
  assert.ok(!ids.has(m.id), `duplicate id ${m.id}`);
  ids.add(m.id);
  // 3) 给人和给 AI 看的文字都要有内容
  const steps = typeof m.steps === "function" ? m.steps({}) : m.steps;
  assert.ok(m.title.length >= 8 && m.what.length >= 40 && m.card.button.length >= 3 && steps.length >= 1 && m.recipient.length >= 3, `${m.id}: title, what, card, steps and recipient are required`);
  assert.ok(["money", "repairs", "board", "approvals"].includes(m.card.group), `${m.id}: unknown card group`);
  const keys = new Set<string>();
  for (const f of m.fields) {
    assert.match(f.key, /^[a-zA-Z][a-zA-Z0-9]{1,30}$/, `${m.id}.${f.key}`);
    assert.ok(!keys.has(f.key) && f.key !== "to", `${m.id}: duplicate or reserved key ${f.key}`);
    keys.add(f.key);
    assert.ok(f.label.length >= 3 && f.about.length >= 5, `${m.id}.${f.key}: label and about are required`);
    // 必填的必须写好怎么问用户
    if (f.required) assert.ok(f.ask && /[?？]$/.test(f.ask), `${m.id}.${f.key}: a required field needs a question to ask`);
    if (f.kind === "choice" || f.kind === "choices") assert.ok(f.options.length >= 2, `${m.id}.${f.key}: options`);
  }
  // 4) 什么都没填也写得出一封信，信里不留方括号和 undefined
  // （必须先选州的功能：只填州）
  const empty = m.letter(Object.fromEntries(m.fields.filter((f) => f.kind === "state" && (f.required || f.gate)).map((f) => [f.key, f.kind === "state" ? f.states[0] : ""])));
  assert.ok(empty.length > 80 && !/[\[\]]|undefined|null/.test(empty), `${m.id}: letter with nothing filled in`);
  // 5) 自动接上了：功能清单里有它、聊天和导购的栏位表里有它、收件人邮箱那一栏自动带上
  assert.ok(FEATURES.some((f) => f.id === m.id && f.href === `/#${m.id}-preview`), `${m.id}: not in the catalog`);
  const form = formById(m.id);
  assert.ok(form && form.fields.some((f) => f.key === "to"), `${m.id}: no form`);
  assert.deepEqual(toForm(m).fields.filter((f) => f.required).map((f) => f.key), m.fields.filter((f) => f.required).map((f) => f.key));
}
// 5b) 专用页面的功能：文字齐全，目录里的先后不重复，链接指向的独立页面真的存在（首页弹层在下面第 7 步查）
for (const f of LISTED) {
  assert.match(f.id, /^[a-z][a-z-]{2,40}$/, f.id);
  assert.ok(f.title.length >= 3 && f.what.length >= 20 && /^\/(#[a-z-]+-preview|[a-z-]+)$/.test(f.href), `${f.id}: title, what and href`);
  if (!f.href.startsWith("/#")) assert.ok(fs.existsSync(path.join(__dirname, "../../../app", f.href.slice(1), "page.tsx")), `${f.id}: no page at app${f.href}/page.tsx`);
}
assert.equal(new Set(LISTED.map((f) => f.order)).size, LISTED.length, "two listed features share the same order");
assert.equal(FEATURES.length, LISTED.length + MANIFESTS.length);

// 6) 功能清单里没有重复的编号（老清单和说明书之间也不能撞）
assert.equal(new Set(FEATURES.map((f) => f.id)).size, FEATURES.length, "duplicate feature id in the list");
assert.equal(catalog().length, MANIFESTS.length + LISTED.length);

// 7) 查死代码（2026-12-18 jimmy：名单是个列表，对不上的就该被发现）。老的手写功能还没迁完，这里把首页、功能清单、页面文件三样互相对一遍：
const app = path.join(__dirname, "../../../app");
const home = fs.readFileSync(path.join(app, "page.tsx"), "utf8");
const sections = new Set([...home.matchAll(/id="([a-z-]+-preview)"/g)].map((x) => x[1]));
for (const m of MANIFESTS) sections.add(`${m.id}-preview`);
const linked = new Set([...home.matchAll(/href="#([a-z-]+-preview)"/g)].map((x) => x[1]));
for (const m of MANIFESTS) linked.add(`${m.id}-preview`);
// 六个“业主权力”功能在首页上是用循环画出来的（卡片和弹层都按 POWERS 的编号），源码里搜不到它们各自的链接，这里补上。
for (const id of Object.keys(POWERS)) { sections.add(`${id}-preview`); linked.add(`${id}-preview`); }
const inCatalog = new Set(FEATURES.filter((f) => f.href.startsWith("/#")).map((f) => f.href.slice(2)));
const appSources = fs.readdirSync(app, { recursive: true }).filter((f): f is string => typeof f === "string" && /\.tsx?$/.test(f)).map((f) => fs.readFileSync(path.join(app, f), "utf8")).join("\n");
const problems = [
  // 功能清单里指向的弹层，首页上没有
  ...[...inCatalog].filter((id) => !sections.has(id)).map((id) => `catalog points to #${id} but the home page has no such section`),
  // 首页上有弹层，却没有任何卡片或功能清单指向它（点不到的页面）
  ...[...sections].filter((id) => !linked.has(id) && !inCatalog.has(id)).map((id) => `home page section #${id} is not linked from any card or the catalog`),
  // 首页卡片指向的弹层不存在
  ...[...linked].filter((id) => !sections.has(id)).map((id) => `a home card links to #${id} but there is no such section`),
  // 页面文件没人用
  ...fs.readdirSync(app).filter((f) => /-preview\.tsx$/.test(f)).filter((f) => !appSources.includes(`./${f.slice(0, -4)}"`)).map((f) => `app/${f} is not imported anywhere`),
];
// 已知、暂时保留的对不上（写明原因；新增的对不上一律报错）
const KNOWN: string[] = [];
const fresh = problems.filter((p) => !KNOWN.includes(p));
assert.deepEqual(fresh, [], `dead code or broken links:\n${fresh.join("\n")}`);

// 8) 新功能有没有接上搜索框的导购（2026-12-18 jimmy：以后开发新功能，导购也得跟着适配，不能靠事后想起来。
//    起因：首页上有 8 个功能从没进过导购的目录，是碰巧看首页才发现的）。三样都要对上，对不上就报错：
const slugOfHref = (href: string) => href.match(/^\/#(.+)-preview$/)?.[1];
const listedSlugs = new Set(ALL_FEATURES.map((f) => slugOfHref(f.href)).filter(Boolean));
// 不需要导购问任何内容的功能，逐个写明原因；不在这里的都必须有导购要问的内容。
const NOTHING_TO_ASK: Record<string, string> = {
  emergency: "the page builds the plan itself; nothing the person said is entered on it",
  "bank-access": "the page only shows a package to download",
  inspection: "a camera page; nothing to fill in",
  letters: "a link to the letters page, not a tool with fields",
  "decide-without-meeting": "the director lists the items on the page itself",
  "set-monthly-dues": "the owner or director writes the amounts on the page itself",
};
// 页面用变量接答案的（源码里搜不到带编号的那一行）：写明是哪个文件。
const DYNAMIC_PREFILL: Record<string, string> = { idr: "idr-intake-preview.tsx", adr: "idr-intake-preview.tsx", ...Object.fromEntries(Object.keys(POWERS).map((id) => [id, "owner-power-preview.tsx"])) };
const coverage = [
  // a) 首页上能打开的功能页，都要在导购的目录里
  ...[...sections].map((x) => x.replace(/-preview$/, "")).filter((slug) => !listedSlugs.has(slug)).map((slug) => `the home page has #${slug}-preview but no feature in lib/fretgone/features/defs links to it, so the guide can never offer it`),
  // b) 目录里的功能，导购要知道问什么（或者写明不用问）
  ...ALL_FEATURES.filter((f) => !formOf(f.id) && !NOTHING_TO_ASK[f.id]).map((f) => `${f.id}: the guide has no field table for it (add one in features/page-forms.ts, write it as a manifest, or list it in NOTHING_TO_ASK with the reason)`),
  ...Object.keys(NOTHING_TO_ASK).filter((id) => formOf(id)).map((id) => `${id}: listed in NOTHING_TO_ASK but the guide has a field table for it`),
  // c) 导购问到的内容，功能页要接得住
  ...ALL_FEATURES.filter((f) => formOf(f.id) && !MANIFESTS.some((m) => m.id === f.id)).flatMap((f) => {
    const slug = slugOfHref(f.href) ?? f.href.slice(1);
    const takes = DYNAMIC_PREFILL[slug] ? fs.readFileSync(path.join(app, DYNAMIC_PREFILL[slug]), "utf8").includes("usePrefill(") : appSources.includes(`usePrefill("${slug}"`);
    return takes ? [] : [`${f.id}: the guide collects answers for it but no page calls usePrefill("${slug}")`];
  }),
];
assert.deepEqual(coverage, [], `tools not connected to the AI:\n${coverage.join("\n")}`);
// 9) IDR / ADR 适用的州写在功能文件里，页面里也有一份：两边要一致
{
  const src = fs.readFileSync(path.join(app, "idr-intake-preview.tsx"), "utf8");
  const keys = (name: string) => [...src.slice(src.indexOf(`const ${name}`), src.indexOf("};", src.indexOf(`const ${name}`))).matchAll(/^\s+"?([A-Z][A-Za-z ]+)"?: "/gm)].map((x) => x[1]).sort();
  assert.deepEqual([...(ALL_FEATURES.find((f) => f.id === "idr")?.states ?? [])].sort(), keys("idrLaws"), "idr states differ from the page");
  assert.deepEqual([...(ALL_FEATURES.find((f) => f.id === "adr")?.states ?? [])].sort(), keys("adrLaws"), "adr states differ from the page");
}
// 导购的内行卡（2026-12-19 jimmy：新功能要自动装上下文给搜索框 AI）。新功能必须在 lib/fretgone/open/guide-cards.ts 写一张；
// 下面是写卡之前就有的旧功能，名单只能缩短，不能加。开发注释由生成器自动收进 guide-notes.ts。
{
  const { CARDS } = require("../open/guide-cards") as typeof import("../open/guide-cards");
  const OLD = ["adr", "authority-request", "bank-access", "binding-order", "board-dues-notice", "board-manager", "board-seats", "conflict-notice", "court-records", "damage", "display-rule", "emergency", "encroachment", "entry-notice", "exception-request", "expense-discussion", "financial-obligations", "hoa-audit", "hold-election", "home-business", "idr", "injunctive-relief", "inspection", "letters", "neighbor-letter", "new-owner", "parking-space", "project-oversight", "receiver-notice", "reject-budget", "rental-request", "reserve-study", "shared-bill", "short-term-rental", "tree-hazard", "unauthorized-work", "water-start"];
  const OLD = ["adr", "authority-request", "bank-access", "binding-order", "board-dues-notice", "board-manager", "board-seats", "court-records", "damage", "display-rule", "emergency", "encroachment", "entry-notice", "exception-request", "expense-discussion", "financial-obligations", "hoa-audit", "hold-election", "home-business", "idr", "injunctive-relief", "inspection", "letters", "neighbor-leak", "neighbor-letter", "new-owner", "parking-space", "project-oversight", "receiver-notice", "reject-budget", "rental-request", "reserve-study", "shared-bill", "short-term-rental", "tree-hazard", "unauthorized-work", "water-start"];
  // 卡片是给模型读的文字，jimmy 2026-12-22 起要他点头才新增（见 CLAUDE.md）。没批准之前，由代码决定什么时候带出它，或者只用他批过的 pickNote，写明在哪个文件。
  const BY_CODE: Record<string, string> = { "presuit-offer": "lib/fretgone/brain/first-step.ts", "report-hazard": "lib/fretgone/brain/first-step.ts", "decide-without-meeting": "lib/fretgone/features/defs/decide-without-meeting.ts", "ask-owners": "lib/fretgone/features/defs/ask-owners.ts", "set-monthly-dues": "lib/fretgone/features/defs/set-monthly-dues.ts" };
  for (const [id, file] of Object.entries(BY_CODE)) assert(!CARDS[id] && fs.existsSync(path.join(__dirname, "../../..", file)), `${id}: it has a note now, or ${file} is gone; fix BY_CODE`);
  for (const f of ALL_FEATURES) {
    if (BY_CODE[f.id] || f.hidden) continue; // hidden：说明文字还没批，网站 AI 看不见它，不用卡
    assert(CARDS[f.id] || OLD.includes(f.id), `${f.id}: add an insider note (use, avoid, cannot) in lib/fretgone/open/guide-cards.ts so the search guide knows when to offer it`);
    assert(!(CARDS[f.id] && OLD.includes(f.id)), `${f.id}: it has a note now, remove it from the OLD list here`);
  }
}
// 专用页面写了步骤的，网站 AI 读得到同一份（2026-12-23：AI 说征询发出后不能延期，其实可以）
{
  const { flowText } = require("../open/guide-flows") as typeof import("../open/guide-flows");
  assert(flowText("ask-owners").includes("give owners more time"), "ask-owners: the AI cannot read what the board can do after sending");
  assert(flowText("decide-without-meeting").includes("stop it on your page and start again"), "decide-without-meeting: the AI cannot read what the director can change");
  for (const f of LISTED) for (const s of f.steps ?? []) assert(flowText(f.id).includes(s.text), `${f.id}: the AI does not get the step "${s.title}"`);
}
// 没说要改什么时，不许替用户挑一样（2026-12-23 实测：想挂灯串的人拿到一封申请空调的信）
{
  const m = MANIFESTS.find((f) => f.id === "change-request");
  assert(m && !/air conditioner/i.test(m.letter({ ...m.defaults })), "change-request: the letter asks for an air conditioner nobody mentioned");
}
console.log(`feature list ok: ${MANIFESTS.length} manifests + ${LISTED.length} with their own page`);
