import { MANIFESTS } from "@/lib/fretgone/features/defs";
import { stateOffice } from "@/workers/gmail/state-office.mjs";
import { YARD_ENTRIES, yardKinds } from "@/workers/gmail/change-request.mjs";
import { sayEntries } from "@/workers/gmail/knowledge.mjs";
import TOWING from "@/workers/gmail/law-sweeps/towing.mjs";
import { MEETING_STATES } from "@/workers/gmail/special-meeting-states.mjs";

// 我们自己读过原文的法条，按州和问题翻出来（2026-12-21 观察真实页面时发现：第一次提问就问“俄亥俄几天内要申请听证”，
// 我们的罚款信里明明写着，它却去联网搜，再叫人自己核对）。这些句子都来自各功能的信和提醒，信里的法条必须读过原文才许写。
// 不调模型、不联网，几十毫秒。
// 全美扫描里读过、摘下原文的条文（scripts/law-sweeps/section-text.mjs 生成）。多是公寓法，独栋小区未必适用。
import SECTIONS from "./section-text.json";

const REPAIR = /\bleak|water damage|\brepair|\bmaintain|maintenance|\bmou?ld\b|\broof|\bpipe|漏水|渗水|维修|发霉|屋顶|水管/i;

const LATE = /late (fee|charge|payment)|interest|past due|delinquen|滞纳金|罚息|逾期/i;

const ASSESS = /special assessment|dues (went|increase|raised)|raised? (our |the )?(dues|assessment)|assessment increase|reserve|特别摊派|涨(会费|物业费)|储备金/i;

const ARCH = /fence|architectur|\bflag|solar|antenna|satellite|landscap|drought|charging|\bARC\b|exterior|围栏|太阳能|国旗|充电|景观/i;

const AMEND = /amend|new rule|changed? (the |our )?(rules|bylaws|declaration|cc&?rs?)|grandfather|retroactiv|改(章程|规约|规则)|新规|溯及/i;

const MEET = /meeting|election|\bvot(e|ing)\b|prox(y|ies)|ballot|recall|remove (a |the )?(director|president|board)|quorum|开会|选举|投票|罢免|代理票/i;

// 拖车多在各州车辆法里，本地没有原文：只给条号和网址，让它打开读了再说。
const TOW = /\btow(ed|ing)?\b|拖车|拖走/i;

const MANAGER = /management (company|contract)|property manager|managing agent|community manager|物业(管理)?公司|物业经理/i;
const CONFLICT = /conflict of interest|fiduciar|self[- ]dealing|kickback|(his|her|their) own (company|business|relative)|利益冲突|受托责任|回扣|自己的公司/i;

const STOP = new Set("the a an and or of to in on for my our your is are was be can do does did how what when who which with have has had not no it its this that they them their i we you me hoa condo association board law statute code section state official text homeowners community owner owners after before from about ask".split(" "));
const stems = (text: string) => new Set((text.toLowerCase().match(/[a-z]{3,}/g) ?? []).filter((w) => !STOP.has(w)).map((w) => w.replace(/(ations?|ings?|ments?|ed|es|s)$/, "")));

export function ourLaw(state: string, question: string): string {
  const full = MEETING_STATES.find((s: string) => s.toLowerCase() === state.toLowerCase());
  if (!full) return "";
  const asked = stems(question.replace(new RegExp(full, "gi"), " "));
  const found = MANIFESTS.flatMap((m) => {
    if (m.hidden || !m.fields.some((f) => f.kind === "state")) return [];
    const lines = new Set<string>();
    // 独栋小区和公寓常常是两条不同的法：两种都翻。
    for (const home of [{}, { condo: true, kind: "condo" }]) {
      try {
        const answers = { ...m.defaults, ...home, state: full } as Parameters<typeof m.letter>[0];
        for (const l of m.letter(answers).split("\n")) if (l.includes("§")) lines.add(l.trim());
        const note = m.note?.(answers);
        if (note?.includes("§")) lines.add(note);
      } catch {}
    }
    if (!lines.size) return [];
    // 标题说的是这个功能管什么，比信里的长句更能说明对不对题。
    const topic = stems(`${m.id} ${m.title} ${m.what}`);
    const body = stems([...lines].join(" "));
    const score = [...asked].reduce((n, w) => n + (topic.has(w) ? 3 : body.has(w) ? 1 : 0), 0);
    return score >= 4 ? [{ score, text: `${m.title}: ${[...lines].join(" ")}`.slice(0, 1600) }] : [];
  }).sort((a, b) => b.score - a.score).slice(0, 2).map((x) => x.text);
  const fix = REPAIR.test(question) ? (SECTIONS.maintenance as Record<string, { section: string; url: string; text: string }>)[full] : undefined;
  if (fix) found.unshift(`Who repairs what, ${full} §${fix.section.replace(/^§\s*/, "")} as we read it (usually from the condominium act, so check it covers this kind of home; the declaration can change it): ${fix.text}`);
  const late = LATE.test(question) ? (SECTIONS.lateFees as Record<string, { section: string; text: string }>)[full] : undefined;
  if (late) found.unshift(`Late fees and interest, ${full} §${late.section.replace(/^§\s*/, "")} as we read it (check it covers this kind of home, condominium or HOA): ${late.text}`);
  const money = ASSESS.test(question) ? (SECTIONS.assessments as Record<string, { section: string; text: string }>)[full] : undefined;
  if (money) found.unshift(`Special assessments, dues increases and reserves, ${full} §${money.section.replace(/^§\s*/, "")} as we read it (check it covers this kind of home, condominium or HOA): ${money.text}`);
  const home = ARCH.test(question) ? (SECTIONS.architecture as Record<string, { section: string; text: string }>)[full] : undefined;
  if (home) found.unshift(`Changes to a home, ${full} §${home.section.replace(/^§\s*/, "")} as we read it (it may cover only one item such as flags, solar or charging, and only condominiums or only HOAs): ${home.text}`);
  const docs = AMEND.test(question) ? (SECTIONS.governing as Record<string, { section: string; text: string }>)[full] : undefined;
  if (docs) found.unshift(`Changing the governing documents, ${full} §${docs.section.replace(/^§\s*/, "")} as we read it (often the condominium act only; the documents may set their own vote): ${docs.text}`);
  const meet = MEET.test(question) ? (SECTIONS.meetings as Record<string, { section: string; text: string }>)[full] : undefined;
  if (meet) found.unshift(`Meetings, voting and removal, ${full} §${meet.section.replace(/^§\s*/, "")} as we read it (one section only, often the condominium act; other points may sit elsewhere): ${meet.text}`);
  // 节水院子、人造草、看不见的后院：信里按细节才写的那几句，问到时一样翻出来（默认答案的信里没有它们）。
  found.unshift(...sayEntries(YARD_ENTRIES, "yard", { state: full, yard: yardKinds(question) }));
  const tow = TOW.test(question) ? (TOWING.where as Record<string, { has?: string; url: string }>)[full] : undefined;
  if (tow?.has) found.unshift(`Towing, ${full}: the section that covers it is ${tow.has} at ${tow.url} . Open it with open_page before saying what it requires.`);
  type One = Record<string, { section: string; text: string }>;
  const manager = MANAGER.test(question) ? (SECTIONS.manager as One)[full] : undefined;
  if (manager) found.unshift(`Management contracts and managers, ${full} §${manager.section.replace(/^§\s*/, "")} as we read it (often only about contracts the developer signed; say which it is): ${manager.text}`);
  const conflict = CONFLICT.test(question) ? (SECTIONS.conflict as One)[full] : undefined;
  if (conflict) found.unshift(`Director duties and conflicts, ${full} §${conflict.section.replace(/^§\s*/, "")} as we read it (check which kind of association it covers): ${conflict.text}`);
  if (/\b(complain|ombuds|agency|attorney general|state office|report (them|the))/i.test(question)) {
    const o = stateOffice(full) as { office?: string };
    if (o.office) found.push(`State office: ${JSON.stringify(o)}`);
  }
  return found.join(" | ");
}
