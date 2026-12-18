// 网页上的聊天助手（jimmy 2026-12-10："也给人类用，可能有人想口头说话操作我的网页，聊的五花八门，比如反馈建议"）。
// 一轮 = 一次 Gemini 免费档调用：判断对方想干什么（出信 / 打开页面上的某个功能 / 提反馈 / 问问题 / 闲聊），
// 顺便抽出出信要的事实、写一句简短回答。三条能直接出信的线交给 converse()（确定性模板，跟 /open 同源）；
// 其它功能就回一个"打开"按钮，由前端把首页对应的浮层打开——这就是"说话操作网页"。
// 反馈存库并抄一份到 contact@ 邮箱。模型不可用时退回关键词识别，照样能出信、能收反馈。
import { decodeForm, formById, formTurn, missing, type Extract, type Values } from "./form-chat";
import { generateWithRetry } from "./gemini-call";
import { GoogleGenAI } from "@google/genai";
import { HOTLINE, isHappening } from "@/workers/gmail/emergency-intake.mjs";
import { converse, decodeContext, encodeContext, guess, type Known, merge, sanitize } from "./agent";
import { buildDraft, FLOW_IDS, FLOWS, newReference, PROBLEM_IDS, SITE } from "./guides";

/** 首页上的功能（跟 app/page.tsx 的按钮一一对应；href 是打开它的锚点或页面）。 */
export const FEATURES = [
  { id: "idr", title: "Start IDR (talk it out with the board)", href: "/#idr-preview", what: "Request internal dispute resolution with your board." },
  { id: "adr", title: "Start ADR (mediation)", href: "/#adr-preview", what: "Request alternative dispute resolution, such as mediation." },
  { id: "records", title: "Get HOA financial records", href: "/#records-preview", what: "Ask your HOA for its financial records." },
  { id: "court-records", title: "Make your HOA hand over records", href: "/#court-records-preview", what: "Use your state's courts when the HOA ignores a records request." },
  { id: "fine-dispute", title: "Dispute an HOA fine", href: "/#fine-dispute-preview", what: "Make the board show the rule and give you the hearing your state requires." },
  { id: "account-dispute", title: "Dispute an HOA bill", href: "/#account-dispute-preview", what: "Wrong charges, late fees, a repair charge, a payment plan, collection or court papers over dues." },
  { id: "expense-discussion", title: "Discuss an HOA expense", href: "/#financial-discussion-preview", what: "Ask the board to invite homeowners into the conversation about an expense." },
  { id: "inspection", title: "Visual inspection", href: "/inspection", what: "Photograph anything in question, add the HOA rule, and see what the evidence supports." },
  { id: "damage", title: "Settle a damage claim", href: "/settlement", what: "Work toward an agreement on damage and repair costs." },
  { id: "petition", title: "Remove directors or call a vote", href: "/#special-meeting-preview", what: "Remove board members, make the board call an owners' meeting, or send a letter many owners sign." },
  { id: "board-seats", title: "Fill empty board seats", href: "/#board-seats-preview", what: "Too few directors or a deadlocked board: invite neighbors and ask the board to appoint them." },
  { id: "amendment", title: "Change your HOA’s rules", href: "/amendment", what: "Invite your neighbors to change your governing documents together." },
  { id: "owner-request", title: "Get your manager to answer", href: "/#follow-up-preview", what: "Calls and emails ignored? Email them with us copied; no answer in 2 business days and your AI assistant calls their office." },
  { id: "contractor", title: "Stop a contractor bothering you", href: "/#contractor-notice-preview", what: "Crew starting at 6 a.m., working on your lot, or blocking your driveway? Email them and copy the association. Not for damage a contractor caused to your property: use a free letter for that." },
  { id: "emergency", title: "Emergency repairs without a manager", href: "/#emergency-plan-preview", what: "Propose a plan to your board; once directors approve, our AI calls the approved vendor when an owner reports." },
  { id: "ev-charger", title: "Get an EV charger approved", href: "/#ev-charger-preview", what: "Ask your board to approve an EV charger with a letter that accepts every condition your state lets the HOA set." },
  { id: "bank-access", title: "Get bank access back", href: "/#bank-access-preview", what: "Our AI secretary runs a short online board meeting and prepares the bank papers." },
  // 2026-12-16：首页搜索框就是这个聊天助手；漏水堆读完后新增的功能也要让它认得，能直接带人过去。
  { id: "water-start", title: "Water coming in? Start here", href: "/#water-start-preview", what: "Not sure whose problem water coming in is? Say where it comes from, and we point you to the right letter." },
  { id: "repair", title: "Get a repair done", href: "/#repair-preview", what: "Asked for months and still waiting? Send the board a written repair request with every date and a date to answer by." },
  { id: "neighbor-leak", title: "Water from your neighbor's unit", href: "/#neighbor-leak-preview", what: "Water coming from the unit above or next door: a calm letter to the neighbor asking for their insurer and claim number, then a letter to the board." },
  { id: "neighbor-rules", title: "A neighbor is breaking the rules", href: "/#neighbor-rules-preview", what: "Noise, smoke, work at the wrong hours, renters, trash: a calm note to the neighbor, then a letter asking the board to enforce the rule." },
  { id: "resale-docs", title: "Selling? Get the HOA documents", href: "/#resale-docs-preview", what: "Selling and the HOA will not send the documents or the statement of what you owe: a written request that names your closing date and cites the state deadline where we have read it." },
  { id: "change-request", title: "Get a change to your home approved", href: "/#change-request-preview", what: "Ask the board to approve a fence, an exterior change, an air conditioner, solar panels, a dryer vent, an internet line, security screens or an assistance animal, with a disability accommodation option." },
  { id: "conflict-notice", title: "A director or manager may profit from a contract", href: "/#conflict-notice-preview", what: "A director's company, a relative or the manager's sister company doing the work: ask the board to disclose any interest and send the contract and every bid." },
  { id: "rental-request", title: "Rent out your home despite a limit", href: "/#rental-request-preview", what: "The HOA caps rentals or will not let you rent: ask for the rule, the count and your place on the list in writing; California owners get the statute that protects them." },
  { id: "assessment-increase", title: "Dues jumped or a special assessment landed", href: "/#assessment-increase-preview", what: "Ask the board in writing for the budget, the notice, the meeting minutes and the rule behind a big dues increase or a special assessment; California owners get the statute that limits big jumps." },
  { id: "tow-notice", title: "The HOA towed your car", href: "/#tow-notice-preview", what: "Towed from the lot or threatened with it: ask in writing for the reason, the sign or notice relied on, the towing company and the authorization; California owners get the statute that sets the conditions." },
  { id: "management-company", title: "Your management company is not doing its job", href: "/#management-company-preview", what: "Owners cannot fire a manager but the board can: ask the board in writing for the management contract, the fees and bank statements, and put the manager on the agenda; California owners get the statutes behind that right." },
  { id: "authority-request", title: "Is this HOA even valid? Do you have to pay?", href: "/#authority-request-preview", what: "Never agreed to an HOA, or it started after you bought: ask in writing for the recorded document that gives it power over your home and the provision for your assessment, and for it to hold off on liens and collections until it answers." },
  { id: "free-letter", title: "Write your own letter", href: "/#free-letter-preview", what: "When no form fits: describe what happened and what you want in a few sentences and our AI assistant drafts a polite letter with specific requests and a written reply date, for you to edit and send; it can also write a notice to all owners." },
  { id: "neighbor-letter", title: "A friendly note to your neighbor", href: "/#neighbor-rules-preview", what: "Before involving the board: a calm, specific note to a neighbor about noise, smoke, trash, parking or pets, that keeps the peace and leaves a record." },
  { id: "open-meetings", title: "The board does not hold or announce meetings", href: "/#open-meetings-preview", what: "No meetings, no notice, owners shut out, no minutes: ask the board in writing for the next meeting and agenda, to confirm owners may attend and speak, and for the last 12 months of minutes; California owners get the open meeting law." },
  { id: "unauthorized-work", title: "Someone worked on your property without asking", href: "/#unauthorized-work-preview", what: "A director or the board had a contractor work on your property or changed your home or yard without permission: ask in writing to stop, to see the written authority, who did it and who pays for the damage." },
  { id: "reserve-study", title: "The board will not plan for big repairs", href: "/#reserve-study-preview", what: "No reserve study, no funding plan, a budget nobody sees, repairs put off: ask the board in writing for the latest reserve study, the funding plan and balance, and the budget; California owners get the reserve and budget report law." },
  { id: "board-election", title: "The board election was not run fairly", href: "/#board-election-preview", what: "Little notice, no way to run or nominate, doubts about ballots or proxies, or no election records: ask in writing for the election rules and inspector, nomination deadline and candidates, when and where ballots are counted, and to inspect ballots; California owners get the election rules." },
  { id: "group-action", title: "Do it together with your neighbors", href: "/#group-action-preview", what: "Owners acting together: invite neighbors, ask a lawyer to advise the group and tell the lender early (dissolving or changing the HOA), or sign one joint letter to the board; each from your own email." },
  { id: "developer-turnover", title: "The developer still controls the HOA", href: "/#developer-turnover-preview", what: "No elected board, no owners meeting, promised amenities not finished: ask the developer in writing for the handover date or conditions, the first owners meeting, the directors, the budget and the recorded documents." },
  { id: "equal-enforcement", title: "The HOA fines you for what others do too", href: "/#equal-enforcement-preview", what: "Cited for something neighbors do too and nothing happens to them: ask the board in writing for the rule and when it was first enforced, similar complaints in the last 12 months and what was done, and to hold the fine until it replies." },
  { id: "street-parking", title: "The HOA bans parking on the street outside your home", href: "/#street-parking-preview", what: "Fined or threatened with a tow for parking on a street that may be public: ask the association in writing where its authority over this street comes from, whether it owns the street, how owners were told, and to hold the fine and the tow." },
  { id: "access-cutoff", title: "The HOA shut off your gate fob, garage or mailbox", href: "/#access-cutoff-preview", what: "Locked out over your account or a dispute: ask in writing to restore the access you need to get into your home, and to see the rule, the notice and hearing, and an itemized balance with any disputed amount shown separately." },
  { id: "project-oversight", title: "The HOA is starting a big project and owners will pay", href: "/#project-oversight-preview", what: "A roof, a facade, a pipe replacement and a big bill coming: ask the board in writing for the contract and scope, the bids, the contractor's license and insurance, the engineer's report and the payment schedule, and for a meeting before work starts." },
  { id: "rules-vote", title: "The board changed a rule without asking owners", href: "/#rules-vote-preview", what: "A new rule or an amendment you never voted on: ask the board in writing for its full text, the date and the meeting or ballot, the notice sent, the vote result and the number needed, and the recorded copy, and not to enforce it until then." },
  { id: "board-dues-notice", title: "You are on the board: remind an owner about unpaid dues", href: "/#board-dues-notice-preview", what: "A courteous first notice from a board member or manager to an owner behind on dues: amount and period, how to pay, a payment plan, proof of payment if the records are wrong; no threats and no law." },
  { id: "letters", title: "Free letters for every state", href: "/open", what: "All state-law letters in one place." },
] as const;

export type FeatureId = (typeof FEATURES)[number]["id"];
const FEATURE_IDS = FEATURES.map((f) => f.id) as string[];

export type ChatTurn = { role: "user" | "assistant"; text: string };
export type ChatAction = { type: "open"; href: string; label: string } | { type: "mailto"; href: string; label: string } | { type: "link"; href: string; label: string };
export type ChatReply = {
  text: string;
  /** 给语音朗读的一两句（不念整封信、不念链接）。 */
  spoken: string;
  actions: ChatAction[];
  /** 页面应当自动做的一步（打开功能、打开信件页），聊着聊着就操作页面。 */
  go?: ChatAction;
  /** 聊天里已经问清的答案：页面打开对应功能时自动填进去（2026-12-18 jimmy：聊清楚再替用户点功能按钮）。 */
  fill?: { feature: string; values: Record<string, string> };
  contextId: string;
  intent: Intent;
  feedback?: string;
};

type Intent = "letter" | "open_feature" | "feedback" | "question" | "price" | "smalltalk" | "other";

export type Brain = {
  intent: Intent;
  feature?: FeatureId;
  reply?: string;
  feedback?: string;
  contact?: string;
  facts: Known;
};

export type Think = (text: string, history: ChatTurn[], known: Known) => Promise<Brain | null>;

export const SCHEMA = {
  type: "object",
  properties: {
    intent: {
      type: "string",
      enum: ["letter", "open_feature", "feedback", "question", "price", "smalltalk", "other"],
      description:
        "letter: they want help writing to their HOA/board/manager about a fine, account charges, or an unresponsive manager. open_feature: they want to use or see another feature on the site, or to go somewhere on it. feedback: suggestions, complaints, bug reports or praise about FretGone itself. price: what it costs or who pays. question: any other question about FretGone or HOA matters. smalltalk: greetings, thanks. other: anything else.",
    },
    feature: { type: "string", enum: ["", ...FEATURE_IDS], description: "The site feature that best fits, if any." },
    reply: { type: "string", description: "Your next chat message: one or two sentences." },
    feedback: { type: "string", description: "intent=feedback: their feedback, faithfully, in their words." },
    contact: { type: "string", description: "An email address they gave so we can reply, if any." },
    flow: { type: "string", enum: ["", ...FLOW_IDS], description: "Only for intent=letter." },
    state: { type: "string", description: "Full US state name, if they said where the home is." },
    kind: { type: "string", enum: ["", "hoa", "condo"] },
    to: { type: "string", description: "Board or manager email if given." },
    hoaName: { type: "string" },
    name: { type: "string" },
    home: { type: "string" },
    fines: { type: "array", items: { type: "string" } },
    problems: { type: "array", items: { type: "string", enum: PROBLEM_IDS } },
    details: { type: "string" },
    request: { type: "string" },
    phone: { type: "string" },
  },
  required: ["intent", "reply"],
};

// 能用代码保证的不写进提示词（2026-12-13 jimmy："让代码承担"）：价格、紧急号码、道谢、事实核对、不许声称已发送都在下面。
export const SYSTEM = `You are the assistant on fretgone.com. Chat briefly, like a person, in the language they use. Give general information only; do not judge who is right.

Features:
${FEATURES.map((f) => `- ${f.id}: ${f.title}: ${f.what}`).join("\n")}`;

// 出信过程中说"发/寄/打开邮箱"：直接打开邮箱应用
const SEND = /^\s*(ok(ay)?[,!. ]*)?(send( it)?|email it|open (it )?in (my )?email( app)?|go ahead( and send)?|i'?m ready|yes,? send)\b|^\s*(发送?|发吧|寄出?|打开邮箱|可以发了)/i;

// 定价的唯一出处：问价钱时由代码原样回它；收信程序写产品笔记时也从这一行读。
export const PRICE = "Your first use of each feature is free. After that it stays free while your HOA is on our plan: $1 per unit a month, paid by the HOA for all its units, with unlimited use for every homeowner there. We don't take individual payments, it has to be your HOA; “Recommend to my HOA” on the home page drafts that email to your board.";
const PRICE_ZH = "每个功能第一次免费。之后只要您的 HOA 在我们的方案上就继续免费：每户每月 1 美元，由 HOA 按总户数支付，小区里每位业主无限使用。个人不能单独付费；首页的“Recommend to my HOA”会替您起草给董事会的邮件。";
const URGENT = `If this is happening now, call or text ${HOTLINE} to get a repair sent; this chat can't dispatch.`;
const URGENT_ZH = `如果现在正在发生，请打电话或发短信到 ${HOTLINE} 派维修；这个聊天框派不了工。`;
const THANKS = "Thank you. The team reads every message.";
const THANKS_ZH = "谢谢，团队每一条都会看。";
const chinese = (s: string) => /[\u4e00-\u9fff]/.test(s);
// 聊天框发不了任何东西：回复里声称发了、联系了的句子整句拿掉。
const CLAIMS = /\b(i|we)('ve| have)? (just |already )?(sent|filed|emailed|submitted|called|texted|contacted|notified|dispatched)\b|(我|我们)(已经|已)?(帮您|帮你|替您|替你)?(发送|发出|寄出|提交|联系了|通知了|派了)/i;
// 再收拾成聊天的样子：去掉排版符号，超长在句末截断。
export function tidy(reply: string, max = 360): string {
  const plain = reply.replace(/\*\*|^#+\s*|^\s*[-•]\s+/gm, "").replace(/\s+/g, " ").trim();
  const all = plain.split(/(?<=[.!?])\s+(?=[A-Z"“])|(?<=[。！？])/).filter((s) => !CLAIMS.test(s));
  let out = "";
  for (const s of all) {
    const next = out ? `${out}${/[。！？]$/.test(out) ? "" : " "}${s}` : s;
    if (out && next.length > max) break;
    out = next;
  }
  return out;
}

/** 名字、房号、邮箱这些要原样出现在他说过的话里才算数（不许模型猜）。 */
export function stated(facts: Known, said: string): Known {
  const hay = said.toLowerCase();
  const kept: Known = { ...facts };
  for (const k of ["name", "hoaName", "home", "phone", "to"] as const) {
    if (kept[k] && !hay.includes(String(kept[k]).toLowerCase())) delete kept[k];
  }
  return kept;
}

/** 模型交上来的东西收拾成统一的样子。 */
export function toBrain(raw: Record<string, unknown> | null): Brain | null {
  if (!raw || typeof raw !== "object") return null;
  const intents: Intent[] = ["letter", "open_feature", "feedback", "question", "price", "smalltalk", "other"];
  return {
    intent: intents.includes(raw.intent as Intent) ? (raw.intent as Intent) : "other",
    feature: FEATURE_IDS.includes(raw.feature as string) ? (raw.feature as FeatureId) : undefined,
    reply: typeof raw.reply === "string" ? raw.reply.trim().slice(0, 800) : undefined,
    feedback: typeof raw.feedback === "string" ? raw.feedback.trim().slice(0, 4000) : undefined,
    contact: sanitize({ to: raw.contact as string }).to,
    facts: sanitize(raw as Known),
  };
}

export const geminiThink: Think = async (text, history, known) => {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) return null;
  try {
    const client = new GoogleGenAI({ apiKey });
    const res = await generateWithRetry(client, {
      model: process.env.FRETGONE_AGENT_MODEL?.trim() || "gemini-3.5-flash-lite",
      contents: JSON.stringify({ known, earlier: history.slice(-8), message: text.slice(0, 2000) }),
      config: { systemInstruction: SYSTEM, responseMimeType: "application/json", responseJsonSchema: SCHEMA, maxOutputTokens: 1024 },
    }, 12_000);
    return toBrain(JSON.parse(res.text ?? "null"));
  } catch (error) {
    console.warn("Assistant model failed", error instanceof Error ? error.message.slice(0, 120) : "unknown");
    return null;
  }
};

/** 没有模型时：只认把握大的。 */
export function fallbackThink(text: string): Brain {
  const facts = guess(text);
  const t = text.toLowerCase();
  if (/\b(feedback|suggestions?|feature request|bug|your (site|website|app)|this (site|website|app))\b|建议|反馈|意见/.test(t)) {
    return { intent: "feedback", feedback: text.slice(0, 4000), facts: {} };
  }
  // 楼上楼下的噪音（没有出现“邻居”这个词）：给邻居的友好小信。
  if (/\b(noise|noisy|loud|footsteps|stomping|thumping|music)\b.{0,40}\b(between (the )?floors|upstairs|downstairs|above (me|us)|below (me|us)|through the (wall|ceiling|floor)s?|from (the )?(unit|apartment) (above|below|next))\b/.test(t)) return { intent: "open_feature", feature: "neighbor-letter", facts: {} };
  // 邻居在我阳台/露台上的行为（踱步、盯着看、站着）：给邻居的友好小信，不是改建申请。
  if (/\b(pace|pacing|stare|staring|watch(es|ing)? me|stand(s|ing)?|loiter\w*|smok\w+)\b.{0,40}\b(my|our) (patio|balcony|deck|porch|window)\b/.test(t)) return { intent: "open_feature", feature: "neighbor-letter", facts: {} };
  // 中文：联合邻居、一起写信/一起投诉/联名。
  if (/(联合|联名|一起|大家一起|召集).{0,8}(邻居|业主|住户)|(邻居|业主|住户).{0,6}(一起|联名|联合)/.test(text)) return { intent: "open_feature", feature: "group-action", facts: {} };
  // 西班牙语：邻居太吵——给邻居的友好小信，不是罚款流程。
  if (/\b(vecino|vecina|vecinos)\b/.test(t) && /\b(ruido|ruidoso|música|ladra|perro|humo|olor|estacion)/.test(t)) return { intent: "open_feature", feature: "neighbor-letter", facts: {} };
  // 想拉别人一起办（邻居、其他业主、合请律师、分摊费用）：走“Do it together”。
  if (/\b(together|join me|join us|with me|same problem|same issue|split (the )?(cost|fee|bill)|share (the )?(cost|fee|bill))\b.{0,60}\b(neighbou?rs?|owners?|residents?|lawyer|attorney|directors?)\b|\b(neighbou?rs?|owners?|residents?)\b.{0,50}\b(together|join me|join us|with me|same problem|same issue)\b|\b(hire|retain|get)\b.{0,25}\b(one|a) (lawyer|attorney)\b.{0,25}\b(together|split|share)|\b(bring|invite|add)\b.{0,25}\b(my )?(neighbou?rs?|other owners|owners|a lawyer|the lender)\b/.test(t) && !/\b(neighbou?r)\b.{0,30}\b(noise|loud|smoke|leak|dog|parking)\b/.test(t)) return { intent: "open_feature", feature: "group-action", facts: {} };
  if (/\b(management (company|firm)|property manager|managing agent|hoa manager|manager)\b/.test(t) && /\b(fire|replace|unresponsive|ignor|not (doing|responding|answering)|never (answer|respond|reply)|will not (answer|respond|reply|give)|won.?t (answer|respond|reply|give)|incompeten|overcharg|useless|bad)/.test(t)) return { intent: "open_feature", feature: "management-company", facts: {} };
  if (/\b(do i (have|need) to (pay|join)|have to join|forced to join|is (the|this|my) hoa (even )?(valid|legal|real)|hoa (is|isn.?t) (valid|legal|enforceable)|never (signed|agreed)|new hoa|started after (i|we) bought)\b/.test(t)) return { intent: "open_feature", feature: "authority-request", facts: {} };
  if (/\b(talk to|speak to|write to|message|text|note to|letter to|tell|ask) (my |the )?(neighbou?r|upstairs neighbou?r|downstairs neighbou?r)\b|\b(before (i )?(involv|go|going|tak)\w* (to )?(the )?(board|hoa)|keep the peace|stay on good terms|without (starting )?a fight)\b/.test(t)) return { intent: "open_feature", feature: "neighbor-letter", facts: {} };
  // 董事会关起门开会、或没收到会议通知：公开会议请求。
  if (/\b(meets?|meeting|meet(ing)?s?) (in secret|in private|privately|behind closed doors)\b|\bbehind closed doors\b|\b(never|didn.?t|did not|haven.?t|have not) (got|get|receive[d]?|received|see|saw) (a |the |any )?(meeting )?(notice|agenda|minutes)\b.{0,30}\b(meeting|board)\b|\bnever (got|received) the (board |annual |owners.? )?meeting (notice|agenda)\b/.test(t) && !/\b(special meeting|recall)\b/.test(t)) return { intent: "open_feature", feature: "open-meetings", facts: {} };
  if (/\b(meetings?|minutes|agenda)\b/.test(t) && /\b(no|not|never|without|refus(e|es|ed|ing)|won.?t|doesn.?t|does not|do not|don.?t|hasn.?t|has not|closed|secret|private|notice)\b/.test(t) && /\b(board|hoa|association)\b/.test(t) && !/\b(special meeting|recall|remove (the )?(director|president))\b/.test(t)) return { intent: "open_feature", feature: "open-meetings", facts: {} };
  if (/\b(without (my )?(permission|asking|consent|approval)|unauthori[sz]ed|didn.?t ask|did not ask|never asked)\b/.test(t) && /\b(contractor|workers?|crew|handyman|landscaper|tree|fence|paint|work(ed)?|cut|remov\w+|chang\w+)\b/.test(t) && /\b(board|president|director|hoa|association|manager)\b/.test(t) && !/\b(charg\w+|billed?|bills?|invoice\w*|fees?|owe)\b/.test(t)) return { intent: "open_feature", feature: "unauthorized-work", facts: {} };
  if (/\b(reserve study|reserve fund|reserves?|funding plan|reserve account)\b/.test(t) && !/\b(special assessment|dues increase|assessment increase)\b/.test(t)) return { intent: "open_feature", feature: "reserve-study", facts: {} };
  if (/\b(election|elections|ballots?|proxy|proxies|nominat\w+|candidates?|vote count)\b/.test(t) && /\b(board|hoa|association|director)s?\b/.test(t) && !/\b(recall|remove (the )?(director|president))\b/.test(t)) return { intent: "open_feature", feature: "board-election", facts: {} };
  if (/\b(dissolv\w+|terminat\w+ the (hoa|association)|get rid of the (hoa|association)|opt out of the (hoa|association)|amend (the )?(declaration|ccrs?|cc&rs|bylaws)|petition|co-?sign|joint letter|sign(ed)? by (several|other) owners)\b/.test(t) && !/\b(recall|remove (the )?(director|president|board)|special meeting)\b/.test(t)) return { intent: "open_feature", feature: "group-action", facts: {} };
  if (/\b(developer|builder|declarant)\b/.test(t) && /\b(control|controls|controlled|turnover|hand ?over|transfer|take ?over|still)\b/.test(t) && /\b(hoa|association|board)\b/.test(t)) return { intent: "open_feature", feature: "developer-turnover", facts: {} };
  if (/\b(pool|gym|clubhouse|playground|tennis court|fountain|elevator|gate|landscaping|front lawn|lawn|grass|sprinklers?|irrigation|trees?|streetlights?|street lights?|sidewalks?|roads?|parking lot|common areas?|roof|hallway|lobby)\b/.test(t) && /\b(closed|broken|not working|neglect\w*|not maintained|unmaintained|dirty|falling apart|damaged|leak\w*|overgrown|never fixed|won.?t fix|will not fix|has not fixed|hasn.?t fixed|out of order|let it die|died|dying|dead|brown|rotting|rotted)\b/.test(t) && !/\b(neighbou?r|next door|upstairs|downstairs)\b/.test(t)) return { intent: "open_feature", feature: "repair", facts: {} };
  if (/\b(selective(ly)? enforc\w*|unequal(ly)? enforc\w*|singled? (me )?out|only (me|us)|picking on (me|us)|other (homes|houses|neighbors|owners) (do|have) (the same|it too)|never enforced|nobody else (gets|got))\b/.test(t)) return { intent: "open_feature", feature: "equal-enforcement", facts: {} };
  if (/\b(street parking|park(ing|ed)? on the street|public (street|road)|on the street)\b/.test(t) && /\b(hoa|association|board|fine|fined|tow|towed|violation|ban|banned|prohibit\w*|not allowed)\b/.test(t)) return { intent: "open_feature", feature: "street-parking", facts: {} };
  if (/\b(changed|replaced|rekeyed|re-keyed) (the )?locks?\b.{0,30}\b(mailbox|package room|gate|door|garage|gym|pool)\b|\b(mailbox|package room|gate|garage|gym|pool)\b.{0,20}\blocks? (was|were|got) (changed|replaced)\b/.test(t)) return { intent: "open_feature", feature: "access-cutoff", facts: {} };
  if (/\b(fobs?|key ?card|garage (door )?(code|opener|remote)|gate (code|opener)|entry code)\b.{0,30}\b(stopped working|not working|no longer works?|doesn.?t work|won.?t work|deactivated|disabled|was changed)\b/.test(t)) return { intent: "open_feature", feature: "access-cutoff", facts: {} };
  if (/\b(fobs?|key ?card|garage (door )?(opener|remote)|gate (code|access|remote)|mailbox|package room|locked (me )?out|shut off my|turned off my|disabled my|deactivated my|cut off my)\b/.test(t) && /\b(hoa|association|board|manager|management|delinquen\w*|owe|behind|dues|account|disabled|deactivated|shut off|turned off|cut off)\b/.test(t)) return { intent: "open_feature", feature: "access-cutoff", facts: {} };
  if (/\b(contractor|contract|bids?|estimate|engineer|scope of work|roofing|re-?roof\w*|facade|repiping|re-?pip\w*|siding|paving|construction project|capital project)\b/.test(t) && /\b(hoa|association|board|manager|management)\b/.test(t) && /\b(special assessment|assessment|project|defective|overpriced|cost|estimates?|bids?|who is paying|pay for)\b/.test(t) && !/\b(without (my )?(permission|asking|consent|approval)|conflict of interest|kickback)\b/.test(t)) return { intent: "open_feature", feature: "project-oversight", facts: {} };
  if (/\b(new rules?|rule change|chang(ed|ing) (a |the |our )?([a-z]+ )?rules?|amendments?|amended|bylaws? change|new bylaws?)\b/.test(t) && /\b(vote|voted|voting|without (a vote|asking|telling)|never (voted|asked|told)|did not (vote|ask)|didn.?t (vote|ask)|how (was|were) (it|they) adopted|can (they|the (hoa|board)) (just )?(change|make|add))\b/.test(t) && !/\b(dissolv\w+|recall|special meeting)\b/.test(t)) return { intent: "open_feature", feature: "rules-vote", facts: {} };
  if (/\b(termites?|pests?|mice|rats|roaches|cockroach\w*|bed ?bugs|mold|mildew|asbestos|rodents?|infestation)\b/.test(t) && /\b(common|walls?|building|hoa|association|board|roof|attic|basement)\b/.test(t) && !/\b(neighbou?r|next door|upstairs|downstairs)\b/.test(t)) return { intent: "open_feature", feature: "repair", facts: {} };
  if (/\b(conflict of interest|self.?benefit\w*|self.?dealing|benefit(ing|s)? (themselves|himself|herself)|kickback|sister company|related to the (president|director|manager)|(spouse|wife|husband|brother|sister|son|daughter|cousin|relative|family member|friend)\b.{0,40}\b(treasurer|director|board member|president|manager|contractor|vendor)|(director|board member|president|treasurer|manager)\b.{0,60}\b(own (company|contractor|business)|his (company|contractor|business)|her (company|contractor|business)|his own|her own))\b/.test(t)) return { intent: "open_feature", feature: "conflict-notice", facts: {} };
  if (/\b(poll|survey|straw poll)\b/.test(t) || (/\b(board|president|director|treasurer|secretary|committee)\b/.test(t) && /\b(collect|gather|ask|get) (the )?(owners?|residents?)('?s?)? (votes?|opinions?|input|feedback|preferences?)\b|\bwhich\b.{0,40}\b(owners?|residents?)\b.{0,30}\bprefer\b|\bprefer\b.{0,30}\b(owners?|residents?)\b/.test(t))) return { intent: "open_feature", feature: "group-action", facts: {} };
  if (/\b(i am|i'?m|as|we are|we'?re) (a |an |the |our )?(on the )?(board|board (member|president|treasurer|secretary)|director|treasurer|hoa president|property manager)\b|\bour board\b|\bwe are the board\b/.test(t) && /\b(owner|resident|homeowner|member)\b.{0,60}\b(will not pay|won.?t pay|not paying|behind|delinquent|unpaid|owes?|has not paid|hasn.?t paid)\b|\b(delinquent|unpaid|overdue)\b.{0,40}\b(dues|assessments?|owners?)\b/.test(t)) return { intent: "open_feature", feature: "board-dues-notice", facts: {} };
  if (/\b(recall|remove|removing|oust|get rid of|vote out|replace)\b.{0,30}\b(the )?(board( members?)?|directors?|president|treasurer|officers?)\b|\b(special meeting|petition)\b.{0,30}\b(remove|recall|owners)\b/.test(t)) return { intent: "open_feature", feature: "petition", facts: {} };
  if (facts.flow) return { intent: "letter", facts };
  const byWord = FEATURES.find((f) => f.id !== "letters" && t.includes(f.title.toLowerCase().split(" (")[0].replace(/^(get|make|start) /, "")));
  if (byWord) return { intent: "open_feature", feature: byWord.id, facts: {} };
  if (/\b(records?|financials?|budget|bank statement)\b/.test(t)) return { intent: "open_feature", feature: "records", facts: {} };
  if (/\b(ceiling|leak(ing|s)?|water (is )?(coming|damage)|flood(ed|ing)?|stains?)\b/.test(t) && /\b(neighbou?r|upstairs|above|next door|unit above)\b/.test(t)) return { intent: "open_feature", feature: "neighbor-leak", facts: {} };
  if (/\b(ceiling|leak(ing|s)?|water (is )?(coming|damage)|flood(ed|ing)?)\b/.test(t)) return { intent: "open_feature", feature: "water-start", facts: {} };
  if (/\b(noisy|too loud|loud|noise|stomp(s|ing)?|smoke|smoking|odor|parking|parks|barking|dog|dogs|block(s|ing)? (my )?driveway|overgrown|junk|run.?down|dilapidated|deteriorat\w*|neglect\w*|eyesore)\b/.test(t) && /\b(neighbor|neighbour|upstairs|downstairs|tenant|renter|next door|cars|vehicles|trucks)s?\b/.test(t)) return { intent: "open_feature", feature: "neighbor-rules", facts: {} };
  if (/\b(selling|sell my|at closing|before closing|closing (date|costs?|documents?|statement)|estoppel|resale|payoff statement|transfer fee|capital contribution|move.?out fee)\b/.test(t)) return { intent: "open_feature", feature: "resale-docs", facts: {} };
  // 邻居之间的小事（树、围栏、摄像头、自行车、垃圾……）：先写一封友好的信给邻居，别当成要 HOA 批准的修改。
  if (/\b(neighbou?rs?|next door|upstairs|downstairs)\b/.test(t) && /\b(trees?|branch(es)?|fence|camera|bikes?|bicycles?|lawn|yard|trash|dumpster|view|addition|footsteps|balcony|plants?|hedge|kids|children|sprinklers?|grill|deck|patio|shed|wiring|electric\w*|pergola|awning)\b/.test(t)) return { intent: "open_feature", feature: "neighbor-letter", facts: {} };
  if (/\b(air conditioner|air conditioning|solar|dryer vent|window unit|security screen|fence|emotional support|esas?|support animals?|service dog|service animal|assistance animal|satellite dish|antenna|siding|hardie|shingles?|gutters?|storm door|window replacement|replace (my |the )?windows?|doorbell|ring camera|security camera|cameras?|flag ?pole|flags?|garage door|front door|shutters?|paint(ing)?|deck|patio|shed|pergola|awning)\b/.test(t)) return { intent: "open_feature", feature: "change-request", facts: {} };
  // 邻居把房子挂到 Airbnb 上违反规则：是"邻居不守规矩"（先给邻居小信、再请董事会执行），不是自己要出租。
  if (/\b(airbnb|vrbo|short[- ]term (rental|renter|guest)s?|sublet(ting)?|subleas(e|ing))\b/.test(t) && /\b(neighbou?r|next door|upstairs|downstairs|someone|tenants?|guests|the (unit|owner))\b/.test(t) && !/\b(i (want|would like|plan|am trying|need) to|can i|may i|my own)\b/.test(t)) return { intent: "open_feature", feature: "neighbor-rules", facts: {} };
  if (/\b(rent(ing)? (out )?(my|the)|rental (cap|limit|restriction)|waiting list.*rent|lease out)\b/.test(t)) return { intent: "open_feature", feature: "rental-request", facts: {} };
  if ((/\b(dues|hoa fees?|assessment)s?\b/.test(t) && /\b(increase[ds]?|jump(ed)?|raised|hike|doubled|special assessment|going up|went up|gone up)\b/.test(t)) || /\b(hoa|board)\b.{0,30}\b(has |have )?increased (too much|again|a lot|the dues)\b/.test(t)) return { intent: "open_feature", feature: "assessment-increase", facts: {} };
  if (/\b(tow(ed|ing)?|booted|impound(ed)?)\b/.test(t)) return { intent: "open_feature", feature: "tow-notice", facts: {} };
  if (/\b(contractor|crew|construction)\b/.test(t)) return { intent: "open_feature", feature: "contractor", facts: {} };
  if (/\b(mediation|adr)\b/.test(t)) return { intent: "open_feature", feature: "adr", facts: {} };
  if (/\b(idr)\b/.test(t)) return { intent: "open_feature", feature: "idr", facts: {} };
  if (/\b(cost|costs|price|pricing|how much|fee|fees|free|plan|pay|payment|subscribe)\b|多少钱|收费|价格|免费|付费|付钱/.test(t)) {
    return { intent: "price", facts: {} };
  }
  if (/^\s*(hi|hello|hey|thanks|thank you)\b/.test(t)) return { intent: "smalltalk", facts: {} };
  // 没有哪张固定表单合适，但明显是在讲自己的 HOA 情况：带去“自由写信”，用几句话说，AI 起草。
  if (t.trim().split(/\s+/).length >= 8 && /\b(hoa|board|association|manager|management|neighbou?r|condo|townhome|unit|owners?|violation|denied|refus(ed|es|ing)|complain(ed|t|ts)?)\b/.test(t)) {
    return { intent: "open_feature", feature: "free-letter", facts: {} };
  }
  return { intent: "other", facts };
}

export type SaveFeedback = (f: { message: string; contact?: string; page?: string }) => Promise<void>;

const feature = (id?: string) => FEATURES.find((f) => f.id === id);
const openAction = (id?: string): ChatAction[] => {
  const f = feature(id);
  return f ? [{ type: "open", href: f.href, label: f.title }] : [];
};
const firstSentence = (s: string) => (s.match(/^[^.!?\n]*[.!?]?/)?.[0] ?? s).trim();

const HELLO =
  "I can write your HOA a letter that cites your state's law (a fine, wrong charges, a manager who won't answer), open any tool on this site, or pass your feedback to the team. What's going on?";

// 出信像聊天：一次只说要紧的一两句、只问一个问题；信本身直接在页面上打开（go），不塞进聊天框。
async function letterTurn(known: Known, shown: boolean, send = false): Promise<ChatReply> {
  const ctx = encodeContext(known);
  if (!known.flow || !known.state) {
    const r = await converse({ data: known, contextId: encodeContext({}) }, async () => ({}));
    const need = (r.data.need as string[] | undefined) ?? [];
    const t = !known.flow
      ? known.state
        ? `${known.state}, got it. Is this about a fine, wrong charges on your account, or a manager who won't answer?`
        : "Sure. Is it a fine, wrong charges on your account, or a manager who won't answer? And which state is the home in?"
      : need.includes("state") || !known.state
        ? "Which state is the home in?"
        : firstSentence(r.text);
    return { text: t, spoken: t, actions: [], contextId: ctx, intent: "letter" };
  }
  const flow = known.flow;
  const d = buildDraft({ ...known, flow, state: known.state }, newReference());
  if (!d.ok) {
    const t = `${firstSentence(d.note)} So there's no letter I can write for ${known.state} on this one.`;
    return { text: t, spoken: t, actions: [], contextId: ctx, intent: "letter" };
  }
  // 说"发""send"就直接打开他的邮箱应用，信、收件人、抄送都已填好；不让人去点按钮
  if (send) {
    const t = known.to ? "Opening it in your email app now. Check it and hit send." : "Opening it in your email app now. Add the board's email in the To line, then send.";
    return { text: t, spoken: t, actions: [], go: { type: "mailto", href: d.links.mailto, label: "Email app" }, contextId: ctx, intent: "letter" };
  }
  const go: ChatAction = { type: "link", href: d.url.replace(SITE, ""), label: "Open the letter page" };
  const actions: ChatAction[] = [];
  const where = d.kindChoice && !known.kind ? `${known.state} HOA` : `${known.state}${d.kindChoice ? ` ${d.kind === "condo" ? "condo" : "HOA"}` : ""}`;
  // 罚款那条把"最坏会怎样"直接告诉业主（jimmy 认可的第五栏），其它线不加
  const worst = flow === "fine-dispute" ? d.facts.find((f) => f.label === "If you don't pay")?.text : undefined;
  const ask = !known.to
    ? `What's ${flow === "owner-request" ? "the manager's" : "the board's"} email? I'll put it in.`
    : flow === "fine-dispute" && !known.fines?.length
      ? "What was the fine for, and how much?"
      : flow === "account-dispute" && !known.details
        ? "What's wrong on the account? Amounts and dates help."
        : flow === "owner-request" && !known.request
          ? "What do you need from them, and by when?"
          : !known.name
            ? "What name should I sign it with?"
            : !known.hoaName
              ? "What's the association called?"
              : "It's ready. Say send and I'll open it in your email app.";
  const condo = d.kindChoice && !known.kind ? " Condo? Tell me, the rules differ." : "";
  // 第一次出信才说"信开好了"和最坏后果；之后每补一条只说"加上了"，再问下一个
  const text = shown ? `Added, the letter on the page is updated. ${ask}` : [`Your ${where} letter is open on the page.${condo}`, worst && firstSentence(worst), ask].filter(Boolean).join(" ");
  const spoken = shown ? `Added. ${ask}` : [`Your ${where} letter is ready.`, ask].join(" ");
  return { text, spoken, actions, go, contextId: ctx, intent: "letter" };
}

// 聊天变成主入口（2026-12-18 jimmy）：像提出一笔交易，先说清用户要做什么、会得到什么。
// 只陈述事实（几句话问完、我写信、他自己检查并发），不规定后面怎么问。
const dealLine = (zh: boolean) =>
  zh
    ? "先说清楚我们要做的事：您回答我几个简短的问题，我来把信写好，您自己检查后从您自己的邮箱发出去。"
    : "Here is what we will do: you answer a few short questions, I write the letter, and you check it and send it from your own email.";

// 功能页接得住聊天答案的功能（页面里有对应的填写项）；其它功能先不动。
const PREFILL = new Set(["group-action"]);
const prefillOf = (contextId: string): Record<string, string> | undefined => {
  const d = decodeForm(contextId);
  if (!d) return undefined;
  const out: Record<string, string> = {};
  for (const [k, v] of Object.entries(d.values)) if (typeof v === "string" && v) out[k] = v;
  return Object.keys(out).length ? out : undefined;
};

export async function chat(
  { text, history = [], contextId, page }: { text: string; history?: ChatTurn[]; contextId?: unknown; page?: string },
  deps: { think?: Think; saveFeedback?: SaveFeedback; extract?: Extract } = {},
): Promise<ChatReply> {
  const msg = text.trim().slice(0, 2000);
  let known = decodeContext(contextId);
  if (!msg) return { text: HELLO, spoken: HELLO, actions: [], contextId: encodeContext(known), intent: "smalltalk" };

  let brain = (await (deps.think ?? geminiThink)(msg, history, known)) ?? fallbackThink(msg);

  // 聊天里问答出信：AI 只抽字段，缺什么由代码问，齐了走功能原来的写信函数（见 form-chat.ts）。
  // 正在填的那份从 contextId 里恢复；用户转去别的事（反馈、价格、别的功能、老的出信线）就放下。
  const active = decodeForm(contextId);
  // 关键词那条路（不调模型）：模型有时只聊几句（other）、把拖车这类说成泛泛出信（letter）、或把什么都往“自由写信”送；
  // 关键词认得出的具体问答功能优先。已经在老的出信线里（known.flow）就不抢。
  const kw = !known.flow ? fallbackThink(msg) : null;
  // 模型只聊几句（other），而关键词认出是老的出信线（罚款、账单、查记录……）：走那条线，别只聊天不给信。
  if ((brain.intent === "other" || (brain.intent === "question" && /\b(my|our|i|we)\b/i.test(msg))) && kw?.intent === "letter" && kw.facts.flow) brain = kw;
  // 同理：关键词认出的是首页上的页面流程（查阅记录、特别会议……），而模型只聊几句，就把那张功能卡片给出去。
  if ((brain.intent === "other" || (brain.intent === "letter" && !brain.facts.flow)) && kw?.intent === "open_feature" && kw.feature && !formById(kw.feature)) brain = kw;
  // 模型挑了“自由写信”，而关键词认出的是首页上的页面流程（罚款、请愿、查记录……）：给那张卡片，比泛泛写信更对路。
  if (brain.intent === "open_feature" && brain.feature === "free-letter" && kw?.intent === "open_feature" && kw.feature && kw.feature !== "free-letter" && !formById(kw.feature)) brain = kw;
  // 模型把“承包商弄坏了我的东西”也送去“别让承包商打扰你”：那张卡不处理赔偿，改写信。
  if (brain.intent === "open_feature" && brain.feature === "contractor" && /\b(damag\w+|dent(ed)?|scratch\w*|broke|broken|destroy\w*|crash\w*|hit my)\b/i.test(msg)) brain = { ...brain, feature: "free-letter" };
  // 董事、司库、经理自己说话（“我是董事会主席……”“我们是董事会……”）：业主那几张表单不对路，改走自由写信（写信人立场由提示词管）；董事专用的几张照旧。
  const BOARD_FORMS = new Set(["board-dues-notice", "group-action", "free-letter", "developer-turnover"]);
  const boardVoice = /\b(board( member)?|manager|treasurer|president|secretary|director) here\b|\bwe are a self.?managed\b|\bour self.?managed (hoa|association|community)\b|\b(our|we have a) (management company|property manager)\b.{0,40}\b(missed|failed|did not|didn.?t)\b|\b(i am|i\'?m|as|we are|we\'?re) (a |an |the |our |on the )?(hoa |board |association )?(board|board member|board president|president|director|treasurer|secretary|property manager|manager|vice president)\b|\bour board\b|\bwe are the board\b|\bthe board (needs|wants|has|have) to (tell|notify|inform|send|remind|write|respond|reply)\b|\bwe (need|want|have) to (tell|notify|inform|remind|write to|respond to) (an |the |our |all )?owners?\b/i.test(msg) && !/\b(my|the) (hoa |board |association )?(president|board|manager|treasurer|directors?)\b.{0,20}\b(is|are|refuses?|will not|won.?t|denied)\b/i.test(msg);
  const kwForm = kw?.intent === "open_feature" && kw.feature && kw.feature !== "free-letter" && formById(kw.feature) ? kw.feature : undefined;
  const chatty = brain.intent === "other" || brain.intent === "question" || brain.intent === "letter";
  let picked: string | undefined = brain.intent === "open_feature" && brain.feature ? brain.feature : chatty && kw?.intent === "open_feature" ? kw.feature : undefined;
  if ((!picked || picked === "free-letter") && kwForm) picked = kwForm;
  if (boardVoice && (!picked || !BOARD_FORMS.has(picked)) && !active) picked = "free-letter";
  // 董事口吻选到“业主一起办”：只有“问全体业主一个问题”（民调、问意见）才对路，其余（办说明会、通知）是董事自己写给业主的信。
  if (boardVoice && picked === "group-action" && !active && !/\b(poll|survey|vote|ask (the )?owners|get (the )?owners.? (opinion|view)|feedback from owners)\b/i.test(msg)) picked = "free-letter";
  // 正在填的那份：用户转去反馈、价格、别的功能就放下；模型只是又选了“自由写信”不算转走
  const elsewhere = picked && picked !== active?.id && picked !== "free-letter" ? picked : undefined;
  const leaving = brain.intent === "feedback" || brain.intent === "price" || (!!active && !!elsewhere) || (active?.id === "free-letter" && !!kwForm);
  const formId = active && !leaving ? active.id : picked && formById(picked) ? picked : undefined;
  const form = formId ? formById(formId) : undefined;
  if (form) {
    const had: Values = active && active.id === form.id ? active.values : {};
    const complete = missing(form, had).length === 0 && Object.keys(had).length > 0;
    const r = await formTurn(form, msg, had, deps.extract, complete && SEND.test(msg));
    if (complete && SEND.test(msg) && r.mailto) {
      const t = "Opening it in your email app now. Check it and hit send.";
      return { text: t, spoken: t, actions: [], go: { type: "mailto", href: r.mailto, label: "Email app" }, contextId: r.contextId, intent: "letter" };
    }
    const actions: ChatAction[] = r.mailto ? [{ type: "mailto", href: r.mailto, label: "Open it in my email app" }] : [];
    // 第一次进入这张表单、还在问问题：先把这笔“交易”说清楚（用户要做什么、会得到什么）。
    const opening = !active && Object.keys(had).length === 0 && !r.mailto;
    const text = opening ? `${dealLine(chinese(msg))} ${r.text}` : r.text;
    // 信出来了、而且这张功能页接得住这些答案：同时把功能页打开并替用户填好，就像他自己点过了功能按钮。
    const fillValues = r.mailto && !complete && PREFILL.has(form.id) ? prefillOf(r.contextId) : undefined;
    if (fillValues) return { text, spoken: r.spoken, actions, go: { type: "link", href: `/#${form.id}-preview`, label: "Open the page" }, fill: { feature: form.id, values: fillValues }, contextId: r.contextId, intent: "letter" };
    return { text, spoken: opening ? `${dealLine(chinese(msg))} ${r.spoken}` : r.spoken, actions, contextId: r.contextId, intent: "letter" };
  }
  const words = guess(msg);
  // 已经在出信的对话里（知道是哪条线），补一句"Florida""condo"之类也算出信
  const continuing = known.flow && (brain.intent === "other" || brain.intent === "smalltalk" || brain.intent === "question") && (Object.values(words).some(Boolean) || Object.values(brain.facts).some(Boolean) || /@/.test(msg));
  const wantsSend = Boolean(known.flow && known.state) && SEND.test(msg);
  const intent: Intent = continuing || wantsSend ? "letter" : brain.intent;

  if (intent === "letter" || (intent === "open_feature" && (FLOW_IDS as string[]).includes(brain.feature ?? ""))) {
    const facts: Known = { ...words, ...stated(brain.facts, [...history.filter((h) => h.role === "user").map((h) => h.text), msg].join("\n")) };
    if (!facts.flow && (FLOW_IDS as string[]).includes(brain.feature ?? "")) facts.flow = brain.feature as Known["flow"];
    known = merge(known, facts);
    const shown = history.some((h) => h.role === "assistant" && h.text.includes("letter is open on the page"));
    return letterTurn(known, shown, wantsSend);
  }

  // 上一句我们请他留邮箱，这一句给了邮箱：把联系方式补进反馈
  const askedEmail = history.at(-1)?.role === "assistant" && history.at(-1)?.text.includes("add your email address");
  const email = msg.match(/[^\s@<>"']+@[^\s@<>"']+\.[a-z]{2,}/i)?.[0];
  if (askedEmail && email) {
    await deps.saveFeedback?.({ message: `(email for the feedback above) ${msg}`, contact: email, page }).catch(() => {});
    const t = "Got it. We'll reply to that address.";
    return { text: t, spoken: t, actions: [], contextId: encodeContext(known), intent: "feedback" };
  }

  if (intent === "feedback") {
    const message = brain.feedback || msg;
    await deps.saveFeedback?.({ message, contact: brain.contact, page }).catch(() => {});
    const t = chinese(msg) ? THANKS_ZH : THANKS;
    return {
      text: brain.contact ? t : `${t} If you'd like a reply, add your email address.`,
      spoken: t,
      actions: [],
      contextId: encodeContext(known),
      intent,
      feedback: message,
    };
  }

  if (intent === "price") {
    const t = chinese(msg) ? PRICE_ZH : PRICE;
    return { text: t, spoken: t, actions: [], contextId: encodeContext(known), intent };
  }
  const said = tidy(brain.reply ?? "") || (intent === "open_feature" ? `Opening ${feature(brain.feature)?.title ?? "it"} for you.` : HELLO);
  const urgent = isHappening(msg) && !said.includes(HOTLINE) ? (chinese(msg) ? URGENT_ZH : URGENT) : "";
  const t = urgent ? `${urgent} ${said}` : said;
  const acts = openAction(brain.feature);
  return { text: t, spoken: t, actions: acts, go: intent === "open_feature" ? acts[0] : undefined, contextId: encodeContext(known), intent };
}

