/**
 * 我们自己走成的事，记成和读帖走法一样的几行（fretgone.route_book，source 以 run: 开头），给下一个同样处境的人参考。
 * 纯代码：不调模型写字。认得出人的东西不靠“删得干净”，靠反过来：只有下面词表里的词能留下，人名、小区名、地址、
 * 金额、日期、编号不在表里，自然进不去。写库默认关着（FRETGONE_SAVE_RUNS=1 才写）。
 *
 * “办成了”现在从哪里知道，各信号靠不靠得住（2026-12-26 读代码查的）：
 *  靠得住（办事的一方自己动手或双方签字）：
 *   - 违规案对方在页面上打全名接受和解（violation_case stage='settled'）。是达成约定，不是已经履行。
 *   - 紧急维修的供应商回 done 加费用（emergency_report status='closed'）。
 *   - 和解案业主确认收款（settlement_case data.paidAt）。
 *   - 董事会联署决定（board_consent_item status='approved'）、特别摊派投票结果（data.result.passed）。
 *  半靠得住（业主自己报的）：
 *   - ev_charger_case outcome='approved'（回信第一个词是 approved/yes）。
 *   - presuit_case stage='agreed'（对方同意坐下谈，事情还没解决）和 funnel 里的 'settled'。
 *   - 下面 outcomeSaid：聊天里他本人说对方同意了、修好了、撤了。没有回执。
 *  靠不住，不能当办成：
 *   - 各案子 stage='closed'：多数是回了 done，意思常是“别再催我”，也可能是放弃。
 *   - outbox 'replied'、follow_up 'answered'、escalation 对方回信：只是有回音，回的可能是拒绝。
 *   - who_item done_at：有人勾了自己那一项。
 */
import { createHash } from "node:crypto";
import type postgres from "postgres";
import { ownLetter } from "./own-letter";
import { personTurns } from "./own-words";
import { clean } from "./route-text";
import { MODEL, unit } from "./similar-routes";

export type Outcome = "agreed" | "approved" | "fixed" | "dropped" | "solved";
export type Line = { endsWhen: string; steps: string };
type Message = { role: string; content?: unknown };

const ENDS: Record<Outcome, string> = {
  agreed: "the other side agreed",
  approved: "the request was approved",
  fixed: "the work was done",
  dropped: "the charge or notice was dropped",
  solved: "the owner said it is resolved",
};
const NEXT = "no result yet, so the next letter went out";

// 不确定、否定、设想、问句、又坏了：都不算办成。宁可漏记。
const UNSURE = /[?？]|\b(?:not|never|no|yet|if|when|once|will|would|might|may|could|should|hope|want|need|until|unless|but|again|still)\b|n['’]t\b|没|未|如果|要是|希望|想让|能不能|吗|但|又|还是/i;
const WHO = String.raw`(?:they|the (?:board|hoa|association|manager|management(?: company)?|neighbou?r)|he|she)(?:['’](?:s|ve)| has| have)?(?: just| finally| now)?`;
const SAID: [Outcome, RegExp][] = [
  ["approved", new RegExp(String.raw`\b${WHO} approved\b|\b(?:it|my (?:request|application)) (?:was|got) approved\b|批准了|批下来了|通过了`, "i")],
  ["dropped", new RegExp(String.raw`\b${WHO} (?:waived|dropped|removed the (?:fine|fee|charge|violation)|reversed|refunded|withdrew|cancell?ed)\b|\b(?:fine|fee|charge|violation|lien) (?:was|got|has been) (?:waived|dropped|removed|reversed|refunded|withdrawn|cancell?ed)\b|撤销了|撤了|免了|退给我了|退款了`, "i")],
  ["fixed", new RegExp(String.raw`\b${WHO} (?:fixed|repaired|replaced)\b|\b(?:it|the \w+) (?:is|was|got|has been) (?:fixed|repaired)\b|修好了|换好了`, "i")],
  ["agreed", new RegExp(String.raw`\b${WHO} agreed\b|同意了|答应了`, "i")],
  ["solved", /\b(?:it(?:['’]s| is| got| has been)|(?:the )?(?:problem|issue) (?:is|was|got|has been)) (?:now )?(?:resolved|solved|sorted)\b|\bit worked\b|解决了|搞定了/i],
];

/** 他这一句是不是在说事情办成了；拿不准就不算。 */
export function outcomeSaid(text: string): Outcome | undefined {
  if (/\b(?:again|still)\b|又|还是/i.test(text)) return;
  const sure = text.split(/(?<=[.!?。！？\n])/).filter((s) => !UNSURE.test(s));
  return SAID.find(([, re]) => sure.some((s) => re.test(s)))?.[0];
}

const WORDS = new Set(("a access accommodation account accounting action additional adjacent agenda air allow alteration amenity amount an and animal annual answer appeal application approval approve architectural arrears assessment association assistance attorney audit " +
  "balance balcony ban barking basis before billing board books breach budget building bylaw bylaws camera cancel cancellation car cc&rs ccrs certificate change charge charger charging charges claim cleanup collection common complaint compliance concern condition confirm confirmation conflict consent contract contractor copies copy correction cost costs covenant covenants " +
  "damage deadline deck declaration decision deductible defect delay demand deny denial deposit detector director directors disability disclosure discrimination dispute documents dog door drainage driveway dues duty " +
  "easement election electric emergency enforcement entry estoppel evidence exception exemption explanation extension exterior " +
  "fee fees fence final financial fine fines fire flag flood floor foreclosure form full gate garage gutter " +
  "harassment hazard hearing heat heater history hoa hold home homeowner hose " +
  "immediate improvement information inspection installation insurance interest invoice irrigation issue item itemized " +
  "landscaping late lawn leak leaking ledger letter liability lien light lighting limit list lot " +
  "mail maintenance management manager meeting member members minutes mold money monthly motion move " +
  "neighbor neighbors new noise notice " +
  "objection of official on open opinion order outside overdue owner owners ownership " +
  "package paid panel parking patio payment pending permission permit pest pet petition pipe placement plan plumbing policy pool posting posted pricing privacy process proof property proposal proxy purchase " +
  "question quorum quote " +
  "rate reason receipt receipts recall record records reduction refund reimbursement release relief remedy removal remove rent renewal repair repairs repeat replacement reply report request reserve reserves resolution response responsibility restoration restriction retaliation reversal reverse review revoke right rights roof rule rules " +
  "satellite schedule screen security sewer shared short siding sign signature siren smoke solar special statement status stop storage structural suspension " +
  "tenant term termite time tow towing transfer transparency tree trees " +
  "unauthorized unit unpaid unreasonable urgent use " +
  "vehicle vendor violation violations vote voting " +
  "waiver wall warning water window windows withdraw work written " +
  "about after against as at be by for from in is it my not our the to under us with within without your regarding re follow-up follow up second first").split(" "));
const EDGE = new Set("a about after against an and are as at be before by for from in is it my not of on or our re regarding the to under us with within without your".split(" "));

/** 主题行里只留认不出人的词。剩下不到两个实词就当没有。 */
export function askOf(subject: string): string | undefined {
  const kept = clean(subject.replace(/\[[^\]]*\]/g, " ").replace(/\b(?:at|on)\s+\d[^-–,;(]*/gi, " ")).replace(/the amount/g, " ").split(/[^A-Za-z&-]+/)
    .map((w) => w.toLowerCase().replace(/^-+|-+$/g, "")).filter((w) => WORDS.has(w));
  while (kept.length && EDGE.has(kept[0])) kept.shift();
  while (kept.length && EDGE.has(kept.at(-1)!)) kept.pop();
  const words = kept.filter((w, i) => w !== kept[i - 1]);
  return words.filter((w) => !EDGE.has(w)).length >= 2 ? words.join(" ") : undefined;
}

const toRole = (body: string) => {
  const head = body.split("\n").find((l) => /^[ \t>*]*(?:dear|to|hello|hi|attn|attention)\b/i.test(l)) ?? "";
  return /neighbou?r/i.test(head) ? "neighbor" : /\bmanage(?:r|ment)\b/i.test(head) ? "manager" : /\b(?:board|directors|president|secretary|treasurer|association|hoa)\b/i.test(head) ? "board" : "the other side";
};
const fromRole = (body: string) => (/\n(?:sincerely|regards|thank you)\b[\s\S]{0,120}\b(?:board of directors|president|secretary|treasurer)\b/i.test(body) ? "Board" : "Owner");

/** 一段对话和结果 → 走法那样的几行。对话里没有我们写过的信（英文主题）就没有。 */
export function finishedLine(messages: Message[], outcome: Outcome): Line | undefined {
  const asks = messages.filter((m) => m.role === "assistant" && typeof m.content === "string").flatMap((m) => {
    const letter = ownLetter(m.content as string);
    const ask = letter && askOf(letter.subject);
    return letter && ask ? [{ who: `${fromRole(letter.body)} to ${toRole(letter.body)}`, ask }] : [];
  });
  // 同一件事改了几稿只算一步。
  const sent = asks.filter((a, i) => !(asks[i + 1]?.who === a.who && asks[i + 1].ask === a.ask)).slice(-6);
  if (!sent.length) return;
  return {
    endsWhen: ENDS[outcome],
    steps: sent.map((a, i) => `${a.who}: ${a.ask}; then: ${i < sent.length - 1 ? NEXT : ENDS[outcome]}`).join("\n"),
  };
}

/** 他最新这句话说办成了，就给出走法；否则没有。接线用这一个。 */
export function finishedFrom(messages: Message[]): Line | undefined {
  const said = String(personTurns(messages).at(-1)?.content ?? "").split("\nWhat they just wrote:\n").at(-1)!;
  const outcome = outcomeSaid(said);
  return outcome && finishedLine(messages, outcome);
}

async function embed(text: string): Promise<number[]> {
  const key = process.env.AI_GATEWAY_API_KEY?.trim() || process.env.VERCEL_OIDC_TOKEN?.trim();
  const res = await fetch("https://ai-gateway.vercel.sh/v1/embeddings", { method: "POST", headers: { authorization: `Bearer ${key}`, "content-type": "application/json" }, body: JSON.stringify({ model: MODEL, input: text }), signal: AbortSignal.timeout(8000) });
  if (!res.ok) throw new Error(`finished embed ${res.status}`);
  return ((await res.json()) as { data: { embedding: number[] }[] }).data[0].embedding;
}

/** 记进走法库。开关默认关；同一段对话只留一行。记不上只打日志。 */
export async function saveFinished(sql: postgres.Sql, conversation: string, line: Line, encode = embed): Promise<boolean> {
  if (process.env.FRETGONE_SAVE_RUNS !== "1") return false;
  try {
    const source = `run:${createHash("sha256").update(conversation).digest("hex").slice(0, 16)}`;
    const vec = `[${unit(await encode(`${line.endsWhen}\n${line.steps}`)).join(",")}]`;
    await sql`insert into fretgone.route_book (source, ends_when, steps, vec) values (${source}, ${line.endsWhen}, ${line.steps}, ${vec}::halfvec)
      on conflict (source) do update set ends_when = excluded.ends_when, steps = excluded.steps, vec = excluded.vec, at = now()`;
    return true;
  } catch (e) {
    console.warn("save finished failed", e instanceof Error ? e.message.slice(0, 160) : "unknown");
    return false;
  }
}
