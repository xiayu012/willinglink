// 替董事会办业主表决：会费、一次性收费，和改章程、罢免、选举、别的提案（owner-motion.mjs）。起头是定会费或一次性收费（2026-12-26 从头走了一遍：董事说“帮我把会和表决办起来”，AI 只会递一个页面叫他自己填）。
// 底下是现成的那一套（lib/fretgone/assessment）：通知、会议、每户一票、按州法计票。先只给董事自己发一封，他点头之前业主一个都不联系。
// 这里只管：邮箱必须是他自己打过的（AI 不许编），缺什么如实退回去让 AI 去问，会议时间按当地钟点算。
export type Vote = {
  for?: unknown; monthly?: unknown; monthly_now?: unknown; total?: unknown; reserves?: unknown; what_it_pays?: unknown; why?: unknown; budget?: unknown;
  association?: unknown; state?: unknown; condo?: unknown; meeting?: unknown; time_zone?: unknown; starts_on?: unknown;
  their_name?: unknown; their_email?: unknown; other_directors?: unknown; homes?: unknown; documents_percent?: unknown;
  documents_quorum_percent?: unknown; documents_notice_days?: unknown; documents_count?: unknown; online_voting?: unknown;
  motion?: unknown; person?: unknown; candidates?: unknown; seats?: unknown; they_are_a_director?: unknown; threshold_unknown?: unknown;
};
import { stateName } from "./state-name";
import { amendmentShare } from "@/workers/gmail/amendment-vote-law.mjs";
import { MOTION_KINDS } from "@/workers/gmail/owner-motion.mjs";
import { selfCallRule, selfCallText } from "@/workers/gmail/self-call.mjs";
import { meetingRule, petitionNeedLine, REMOVAL_FACTS } from "@/workers/gmail/special-meeting-states.mjs";

type Start = (body: Record<string, unknown>) => Promise<unknown>;

// 章程里的数只能来自本人说的话或他传的文件（都在 said 里）。AI 填的数那里面找不到，就退回去让它问。
const IN_WORDS: Record<number, RegExp> = { 25: /one[- ]quarter|1\/4|四分之一/i, 33: /one[- ]third|1\/3|三分之一/i, 50: /majority|half|过半|半数|一半/i, 67: /two[- ]thirds|2\/3|三分之二/i, 75: /three[- ](quarters|fourths)|3\/4|四分之三/i, 100: /unanim|一致同意|全体同意/i };
const saidNumber = (said: string, v: string, percent: boolean) => {
  const n = v.replace(/[^\d.]/g, "");
  return Boolean(n) && (new RegExp(`(?<![\\d.])${n.replace(".", "\\.")}(?!\\.?\\d)`).test(said) || (percent && Boolean(IN_WORDS[Math.round(Number(n))]?.test(said))));
};

const line = (v: unknown, most: number) => String(v ?? "").replace(/\s+/g, " ").trim().slice(0, most);
const list = (v: unknown) => (Array.isArray(v) ? v : []).map((x) => line(x, 500)).filter(Boolean);
const MAIL = /[\w.+%-]+@[\w-]+(?:\.[\w-]+)+/g;

/** 当地钟点 “2027-01-20T19:00” 换成确切时刻；写得不对或时区不认识时是空。 */
export function localTime(at: string, zone: string): string {
  const m = /^(\d{4}-\d{2}-\d{2})[T ](\d{2}:\d{2})/.exec(at);
  if (!m) return "";
  const wall = Date.parse(`${m[1]}T${m[2]}:00Z`);
  if (Number.isNaN(wall)) return "";
  try {
    const shown = (t: number) => {
      const p = Object.fromEntries(new Intl.DateTimeFormat("en-US", { timeZone: zone, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" }).formatToParts(t).map((x) => [x.type, x.value]));
      return Date.parse(`${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}:00Z`);
    };
    // 算两遍：夏令时换挡那天，第一遍的偏移可能差一小时。
    let t = wall - (shown(wall) - wall);
    t = wall - (shown(t) - t);
    return new Date(t).toISOString();
  } catch {
    return "";
  }
}

const DUES = ["dues"], CHARGE = ["charge"], MONEY = ["dues", "charge"], OTHER = ["amendment", "removal", "election", "other"];
/** 每一格：说明，和只有哪几种表决才用（不写就是都用）。不放进工具说明里：每次请求都带着三十一格，多数对话从不办表决。 */
const FACTS: Record<string, [about: string, only?: string[]]> = {
  association: ["its name"], state: [""], condo: ["true if it is a condominium"], their_name: [""], their_email: [""], other_directors: ["list: name, email"], homes: ["list, one item per home: unit, name, email, and ownership percentage only if they gave it"],
  meeting: ["YYYY-MM-DDTHH:MM, local time"], time_zone: ["like America/Phoenix"], why: ["the reason for it"],
  they_are_a_director: ["true or false; ask if you do not know", OTHER], motion: ["exact wording of the change or proposal, from their words", ["amendment", "other"]], person: ["director to remove", ["removal"]], candidates: ["list of names", ["election"]], seats: ["how many are open", ["election"]],
  monthly: ["the new dues", DUES], monthly_now: ["the dues now", DUES], budget: ["the budget lines behind the new dues", DUES], total: ["the whole charge", CHARGE], reserves: ["what reserves pay toward it", CHARGE], what_it_pays: ["what the money pays for", MONEY], starts_on: ["YYYY-MM-DD, when it is first due", MONEY],
  documents_percent: ["the percentage their documents require"], documents_quorum_percent: ["the quorum their documents require"], documents_notice_days: ["the days of notice their documents require"], documents_count: ["all = percentage of all homes, voting = percentage of votes cast"],
  threshold_unknown: ["true if they cannot find the documents’ percentage", OTHER], online_voting: ["true only if their documents or law allow it"],
};
const RULES = "Fill documents_*, online_voting and ownership percentages only from their words or files; ask when you do not have them.";

export const OWNER_VOTE_TOOL = { type: "function" as const, function: { name: "hold_owner_vote", description: "Hold an owners' vote with its meeting: dues, a one-time charge, amending the documents, removing a director, a board election, or any other proposal. The board's side starts it; owners who want one first collect signatures with ask_people. We write the notice, email it to each home, and count the votes. Nothing goes out until a director says yes.", parameters: { type: "object", properties: { for: { type: "string", enum: ["dues", "charge", "amendment", "removal", "election", "other"] }, facts: { type: "object", description: "The association, the meeting, the homes and the matter, only from their words or files. Call with only for to get the fact names it takes; nothing is set up until they are there." } }, required: ["for"] } } };

/** AI 叫的那一层：事实装在 facts 里；缺了什么、写了不认得的名字，连同这一种表决要的格子一起退回去。 */
export async function holdOwnerVote(args: Record<string, unknown>, said: string, start: Start): Promise<Record<string, unknown>> {
  const { facts, ...flat } = args, kind = String(args.for ?? "");
  const given: Record<string, unknown> = Object.fromEntries(Object.entries({ ...flat, ...(facts && typeof facts === "object" ? facts : {}), for: args.for }).filter(([, v]) => v !== undefined && v !== null && v !== ""));
  const fields = () => Object.entries(FACTS).filter(([k, [, only]]) => !(k in given) && (!only || only.includes(kind))).map(([key, [about]]) => ({ key, ...(about ? { about } : {}) }));
  const strange = Object.keys(given).filter((k) => k !== "for" && !(k in FACTS));
  if (strange.length) return { sent: false, error: `nothing was set up: there is no fact named ${strange.join(", ")}. Call again with the names below`, fields: fields(), rules: RULES };
  const out = await ownerVote(given as Vote, said, start);
  if (Array.isArray(out.missing)) return { ...out, fields: (out.missing as string[]).filter((k) => k in given && k in FACTS).map((key) => ({ key, about: FACTS[key][0] })).concat(fields() as { key: string; about: string }[]), rules: RULES };
  return out.waiting_for ? { ...out, now: "Tell them what it takes to pass, whether web clicks count and why, and what is not settled." } : out;
}

/** said：他自己说过的全部话（含邮件渠道已核验的寄件地址）。start：建草稿、给他自己发信那一步；填得不对时抛出说得明白的话。 */
export async function ownerVote(ask: Vote, said: string, start: Start): Promise<Record<string, unknown>> {
  const dues = ask.for === "dues", charge = ask.for === "charge", kind = MOTION_KINDS.find((k) => k === ask.for) ?? "";
  const motion = line(ask.motion, 6000), person = line(ask.person, 100), candidates = list(ask.candidates);
  const name = line(ask.their_name, 100), email = line(ask.their_email, 254).toLowerCase(), homes = list(ask.homes), directors = list(ask.other_directors);
  const association = line(ask.association, 200), state = stateName(ask.state) || line(ask.state, 40), budget = String(ask.budget ?? "").trim().slice(0, 6000);
  const zone = line(ask.time_zone, 60), at = localTime(line(ask.meeting, 40), zone);
  const missing = [
    !dues && !charge && !kind && "for", !association && "association", !state && "state", !name && "their_name", !email && "their_email", !homes.length && "homes",
    !zone && "time_zone", !at && "meeting", !kind && !line(ask.starts_on, 10) && "starts_on", !kind && !line(ask.what_it_pays, 300) && "what_it_pays",
    (kind === "amendment" || kind === "other") && !motion && "motion", kind === "removal" && !person && "person", kind === "election" && candidates.length < 1 && "candidates", kind === "election" && !line(ask.seats, 4) && "seats",
    kind && typeof ask.they_are_a_director !== "boolean" && "they_are_a_director",
    dues && !line(ask.monthly, 40) && "monthly", dues && !line(ask.monthly_now, 40) && "monthly_now", dues && !budget && "budget", charge && !line(ask.total, 40) && "total",
  ].filter(Boolean);
  // 佛州 HOA 罢免走书面签名，不是开会投票。
  if (kind === "removal" && state === "Florida" && ask.condo !== true) return { sent: false, not_this_way: `In a Florida HOA directors are recalled in writing, not at a meeting (${REMOVAL_FACTS.Florida.cite}). ${REMOVAL_FACTS.Florida.mechanism.trigger} ${REMOVAL_FACTS.Florida.tip}` };
  // 只有董事能开这个表决。业主要先凑签名逼董事会开会。
  if (kind && ask.they_are_a_director === false) {
    const rule = meetingRule(state, ask.condo === true ? "condo" : "hoa");
    const recall = kind === "removal" ? (REMOVAL_FACTS as Record<string, { mechanism: { trigger: string }; cite: string }>)[state] : undefined;
    return { sent: false, not_this_way: "Only a director can start the vote. First the owners sign a request for a meeting and hand it to the board (ask_people, answer sign).", if_the_board_does_not_act: `${selfCallText(state, ask.condo === true ? "condo" : "hoa")}${selfCallRule(state, ask.condo === true ? "condo" : "hoa") ? " We can write and send that notice, collect proxies, count and send the result: once the signatures are in, start the owners' petition at https://fretgone.com/#special-meeting-preview" : ""}`, signatures_needed: recall ? `${recall.mechanism.trigger} (${recall.cite})` : petitionNeedLine(rule) };
  }
  if (missing.length) return { sent: false, missing };
  // 名字只能是他说过的。
  const unnamed = [...(person ? [person] : []), ...candidates].filter((n) => !said.toLowerCase().includes(n.toLowerCase()));
  if (kind && unnamed.length) return { sent: false, error: `they did not give this name: ${unnamed.join(", ")}` };
  const heard = new Set((said.match(MAIL) ?? []).map((x) => x.toLowerCase()));
  const unheard = [email, ...[...homes, ...directors].flatMap((h) => h.match(MAIL) ?? [])].map((x) => x.toLowerCase()).filter((x) => !heard.has(x));
  if (unheard.length) return { sent: false, error: `they never gave this address: ${[...new Set(unheard)].slice(0, 3).join(", ")}` };
  const pct = line(ask.documents_percent, 12), quorum = line(ask.documents_quorum_percent, 12), notice = line(ask.documents_notice_days, 12);
  const base = ask.documents_count === "all" || ask.documents_count === "voting" ? ask.documents_count : "";
  const shares = homes.flatMap((h) => h.match(/\d+(\.\d+)?\s*%/g) ?? []);
  const made = [
    pct && !saidNumber(said, pct, true) && `documents_percent ${pct}`, quorum && !saidNumber(said, quorum, true) && `documents_quorum_percent ${quorum}`,
    notice && !saidNumber(said, notice, false) && `documents_notice_days ${notice}`, shares.some((s) => !saidNumber(said, s, false)) && "the homes’ ownership percentages",
    ask.online_voting === true && !/online|electronic|e-?vot|网上|线上|在线|电子/i.test(said) && "online_voting",
  ].filter(Boolean);
  if (made.length) return { sent: false, error: `they did not say this and it is not in their files: ${made.join(", ")}. Ask them, or leave it out.` };
  if ((quorum || base) && !pct) return { sent: false, error: "a quorum or a way of counting only applies to the vote their documents require: ask what percentage the documents need" };
  if ((kind === "removal" || kind === "other") && !pct && ask.threshold_unknown !== true) return { sent: false, missing: ["documents_percent"], or: "if they cannot find it, set threshold_unknown" };
  if (kind === "amendment" && !pct && ask.threshold_unknown !== true && !amendmentShare({ state, condo: ask.condo === true })) return { sent: false, missing: ["documents_percent"], or: "if they cannot find it, set threshold_unknown" };
  let brief: unknown;
  try {
    brief = await start({
      online: ask.online_voting === true, byShare: shares.length > 0,
      answers: {
        state, condo: ask.condo === true, hoaName: association, name, role: "director", project: kind ? "" : line(ask.what_it_pays, 300), reason: String(ask.why ?? "").trim().slice(0, 1500),
        ...(charge ? { total: line(ask.total, 40), reserves: line(ask.reserves, 40) } : {}), ...(pct ? { docs: "vote", docsPct: pct } : {}), ...(quorum ? { quorum } : {}), ...(notice ? { docsNotice: notice } : {}), ...(base ? { docsBase: base } : {}),
      },
      ...(kind ? { motion: { kind, text: motion, person, candidates, seats: Number(line(ask.seats, 4)) || 1 } } : {}),
      ...(dues ? { dues: { now: line(ask.monthly_now, 40), monthly: line(ask.monthly, 40), lines: budget } } : {}),
      directors: [email, ...directors.flatMap((d) => d.match(MAIL) ?? []).map((x) => x.toLowerCase())].join("\n"),
      owners: homes.join("\n"), at, tz: zone, dueOn: line(ask.starts_on, 10),
    });
  } catch (e) {
    return { sent: false, error: e instanceof Error && e.name !== "PostgresError" ? e.message.slice(0, 300) : "could not save it just now" };
  }
  return { sent: false, waiting_for: `${name}'s yes; the email we just sent to ${email} opens the notice to read, change and approve`, homes: homes.length, ...(brief ? { tell_them_before_they_say_yes: brief } : {}) };
}
