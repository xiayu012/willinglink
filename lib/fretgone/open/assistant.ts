// 网页上的聊天助手（jimmy 2026-12-10："也给人类用，可能有人想口头说话操作我的网页，聊的五花八门，比如反馈建议"）。
// 一轮 = 一次 Gemini 免费档调用：判断对方想干什么（出信 / 打开页面上的某个功能 / 提反馈 / 问问题 / 闲聊），
// 顺便抽出出信要的事实、写一句简短回答。三条能直接出信的线交给 converse()（确定性模板，跟 /open 同源）；
// 其它功能就回一个"打开"按钮，由前端把首页对应的浮层打开——这就是"说话操作网页"。
// 反馈存库并抄一份到 contact@ 邮箱。模型不可用时退回关键词识别，照样能出信、能收反馈。
import { GoogleGenAI } from "@google/genai";
import { converse, decodeContext, encodeContext, guess, type Known, merge, sanitize } from "./agent";
import { FLOW_IDS, PROBLEM_IDS, SITE } from "./guides";

/** 首页上的功能（跟 app/page.tsx 的按钮一一对应；href 是打开它的锚点或页面）。 */
export const FEATURES = [
  { id: "idr", title: "Start IDR (talk it out with the board)", href: "/#idr-preview", what: "Request internal dispute resolution with your board." },
  { id: "adr", title: "Start ADR (mediation)", href: "/#adr-preview", what: "Request alternative dispute resolution, such as mediation." },
  { id: "records", title: "HOA financial records", href: "/#records-preview", what: "Ask your HOA for its financial records." },
  { id: "court-records", title: "Make your HOA hand over records", href: "/#court-records-preview", what: "Use your state's courts when the HOA ignores a records request." },
  { id: "fine-dispute", title: "Dispute an HOA fine", href: "/#fine-dispute-preview", what: "Make the board show the rule and give you the hearing your state requires." },
  { id: "account-dispute", title: "Fix my HOA account", href: "/#account-dispute-preview", what: "Payments applied to the wrong charge, late fees, a repair charge, or a payment plan." },
  { id: "expense-discussion", title: "Discuss an HOA expense", href: "/#financial-discussion-preview", what: "Ask the board to invite homeowners into the conversation about an expense." },
  { id: "inspection", title: "Visual inspection", href: "/inspection", what: "Photograph a painted surface for a standards-based visual check." },
  { id: "damage", title: "HOA property damage", href: "/settlement", what: "Work toward an agreement on damage and repair costs." },
  { id: "petition", title: "Get neighbors behind your request", href: "/#special-meeting-preview", what: "Collect signatures to make the board call an owners' meeting, or send a letter many owners sign." },
  { id: "amendment", title: "Amend the rules", href: "/amendment", what: "Invite your neighbors to change your governing documents together." },
  { id: "owner-request", title: "Get your manager to answer", href: "/#follow-up-preview", what: "Calls and emails ignored? Email them with us copied; no answer in 2 business days and your AI assistant calls their office." },
  { id: "contractor", title: "Tell the contractor directly", href: "/#contractor-notice-preview", what: "Crew starting at 6 a.m., working on your lot, or blocking your driveway? Email them and copy the association." },
  { id: "emergency", title: "Emergency repairs without a manager", href: "/#emergency-plan-preview", what: "Propose a plan to your board; once directors approve, our AI calls the approved vendor when an owner reports." },
  { id: "ev-charger", title: "Get an EV charger approved", href: "/#ev-charger-preview", what: "Ask your board to approve an EV charger with a letter that accepts every condition your state lets the HOA set." },
  { id: "bank-access", title: "Get bank access back", href: "/#bank-access-preview", what: "Our AI secretary runs a short online board meeting and prepares the bank papers." },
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
  contextId: string;
  intent: Intent;
  feedback?: string;
};

type Intent = "letter" | "open_feature" | "feedback" | "question" | "smalltalk" | "other";

type Brain = {
  intent: Intent;
  feature?: FeatureId;
  reply?: string;
  feedback?: string;
  contact?: string;
  facts: Known;
};

export type Think = (text: string, history: ChatTurn[], known: Known) => Promise<Brain | null>;

const SCHEMA = {
  type: "object",
  properties: {
    intent: {
      type: "string",
      enum: ["letter", "open_feature", "feedback", "question", "smalltalk", "other"],
      description:
        "letter: they want help writing to their HOA/board/manager about a fine, account charges, or an unresponsive manager. open_feature: they want to use or see another feature on the site, or to go somewhere on it. feedback: suggestions, complaints, bug reports or praise about FretGone itself. question: a question about FretGone or about HOA matters. smalltalk: greetings, thanks. other: anything else.",
    },
    feature: { type: "string", enum: ["", ...FEATURE_IDS], description: "The site feature that best fits, if any." },
    reply: {
      type: "string",
      description:
        "Your answer to them: 1 to 3 short sentences, plain words, in the language they wrote in. Only facts from the site description. No legal conclusions about their case. Never say you sent, filed or emailed anything.",
    },
    feedback: { type: "string", description: "intent=feedback: their feedback, faithfully, in their words." },
    contact: { type: "string", description: "An email address they gave so we can reply, if any." },
    flow: { type: "string", enum: ["", ...FLOW_IDS], description: "Only for intent=letter." },
    state: { type: "string", description: "US state or DC where the home is, full name, only if stated." },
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

const SYSTEM = `You are the assistant on fretgone.com. FretGone helps US homeowners and boards deal with HOA and condo association matters: it writes state-law letters people send from their own email, and our AI assistant follows up on deadlines, calls unresponsive management offices, and runs short board meetings. Free letters for all 50 states and DC.

Pricing: for a homeowner, the first use of each feature is free, and they can use every feature once for free. From the second use of the same feature, it stays free for them only while their HOA is on the paid plan: $1 per unit per month, paid by the HOA based on its total unit count, which gives every homeowner there unlimited use. A homeowner cannot pay for themselves: we do not accept individual payment, only the HOA's plan. On the home page, "Recommend to my HOA" drafts an email suggesting the plan to their board.

Site features (id: title: what it does):
${FEATURES.map((f) => `- ${f.id}: ${f.title}: ${f.what}`).join("\n")}

Rules:
- Extract only facts the person states. Never guess a state, name or amount.
- Your reply is short, warm and plain, in the person's language. Point to the feature that fits.
- You give general information, not legal advice. Do not judge who is right in their case.
- You cannot see their documents, send emails, or contact anyone yourself. The site gives them a ready email to send.
- For feedback, thank them and say the team reads every message.
- Facts already known from earlier in the conversation are given; extract only what this message adds or changes.`;

const PRICE =
  "The first time you use each feature, it's free, and you can try every feature once. From the second time on the same feature, it stays free for you while your HOA is on our plan: $1 per unit per month, paid by the HOA. We don't take individual payments; it has to be your HOA. \"Recommend to my HOA\" on the home page drafts that email to your board.";

export const geminiThink: Think = async (text, history, known) => {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) return null;
  try {
    const client = new GoogleGenAI({ apiKey });
    const res = await client.models.generateContent({
      model: process.env.FRETGONE_AGENT_MODEL?.trim() || "gemini-3.5-flash-lite",
      contents: JSON.stringify({ known, earlier: history.slice(-8), message: text.slice(0, 2000) }),
      config: { systemInstruction: SYSTEM, responseMimeType: "application/json", responseJsonSchema: SCHEMA, maxOutputTokens: 1024, abortSignal: AbortSignal.timeout(12_000) },
    });
    const raw = JSON.parse(res.text ?? "null");
    if (!raw || typeof raw !== "object") return null;
    const intents: Intent[] = ["letter", "open_feature", "feedback", "question", "smalltalk", "other"];
    return {
      intent: intents.includes(raw.intent) ? raw.intent : "other",
      feature: FEATURE_IDS.includes(raw.feature) ? raw.feature : undefined,
      reply: typeof raw.reply === "string" ? raw.reply.trim().slice(0, 800) : undefined,
      feedback: typeof raw.feedback === "string" ? raw.feedback.trim().slice(0, 4000) : undefined,
      contact: sanitize({ to: raw.contact }).to,
      facts: sanitize(raw),
    };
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
  if (facts.flow) return { intent: "letter", facts };
  const byWord = FEATURES.find((f) => f.id !== "letters" && t.includes(f.title.toLowerCase().split(" (")[0].replace(/^(get|make|start) /, "")));
  if (byWord) return { intent: "open_feature", feature: byWord.id, facts: {} };
  if (/\b(records?|financials?|budget|bank statement)\b/.test(t)) return { intent: "open_feature", feature: "records", facts: {} };
  if (/\b(contractor|crew|construction)\b/.test(t)) return { intent: "open_feature", feature: "contractor", facts: {} };
  if (/\b(mediation|adr)\b/.test(t)) return { intent: "open_feature", feature: "adr", facts: {} };
  if (/\b(idr)\b/.test(t)) return { intent: "open_feature", feature: "idr", facts: {} };
  if (/\b(cost|costs|price|pricing|how much|fee|fees|free|plan|pay|payment|subscribe)\b|多少钱|收费|价格|免费|付费|付钱/.test(t)) {
    return { intent: "question", reply: PRICE, facts: {} };
  }
  if (/^\s*(hi|hello|hey|thanks|thank you)\b/.test(t)) return { intent: "smalltalk", facts: {} };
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

export async function chat(
  { text, history = [], contextId, page }: { text: string; history?: ChatTurn[]; contextId?: unknown; page?: string },
  deps: { think?: Think; saveFeedback?: SaveFeedback } = {},
): Promise<ChatReply> {
  const msg = text.trim().slice(0, 2000);
  let known = decodeContext(contextId);
  if (!msg) return { text: HELLO, spoken: HELLO, actions: [], contextId: encodeContext(known), intent: "smalltalk" };

  const brain = (await (deps.think ?? geminiThink)(msg, history, known)) ?? fallbackThink(msg);
  const words = guess(msg);
  // 已经在出信的对话里（知道是哪条线），补一句"Florida""condo"之类也算出信
  const continuing = known.flow && (brain.intent === "other" || brain.intent === "smalltalk" || brain.intent === "question") && (words.state || words.kind || brain.facts.state || brain.facts.fines || brain.facts.hoaName);
  const intent: Intent = continuing ? "letter" : brain.intent;

  if (intent === "letter" || (intent === "open_feature" && (FLOW_IDS as string[]).includes(brain.feature ?? ""))) {
    const facts: Known = { ...words, ...brain.facts };
    if (!facts.flow && (FLOW_IDS as string[]).includes(brain.feature ?? "")) facts.flow = brain.feature as Known["flow"];
    known = merge(known, facts);
    const r = await converse({ data: known, contextId: encodeContext({}) }, async () => ({}));
    const d = r.data.draft as { ok?: boolean; links?: { mailto: string }; url?: string; title?: string } | undefined;
    const actions: ChatAction[] = [];
    if (d?.ok && d.links) {
      actions.push({ type: "mailto", href: d.links.mailto, label: "Open in my email app" });
      if (d.url) actions.push({ type: "link", href: d.url.replace(SITE, ""), label: "Open the letter page" });
    } else if (known.flow) actions.push(...openAction(known.flow));
    const spoken = d?.ok
      ? `Here is your ${known.state} letter. Tap "Open in my email app" to send it from your own email.`
      : firstSentence(r.text);
    return { text: r.text, spoken, actions, contextId: r.contextId, intent: "letter" };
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
    const t = brain.reply || "Thank you. The team reads every message.";
    return {
      text: brain.contact ? t : `${t} If you'd like a reply, add your email address.`,
      spoken: t,
      actions: [],
      contextId: encodeContext(known),
      intent,
      feedback: message,
    };
  }

  const t = brain.reply || (intent === "open_feature" ? `Here's ${feature(brain.feature)?.title ?? "that"}.` : HELLO);
  return { text: t, spoken: t, actions: openAction(brain.feature), contextId: encodeContext(known), intent };
}

