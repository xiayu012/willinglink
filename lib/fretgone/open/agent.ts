// 能对话的 FretGone 代理（jimmy 2026-12-10："做了也没坏处，直接动手"）。
// 别人的 AI（ChatGPT、Claude、各种 agent）用 A2A 或 MCP 跟它说一句人话或丢一份结构化数据，
// 它就回一封按州法写好的信 + 一键写信链接。跟 /open 页面同源（buildDraft），所以信一字不差。
//
// 分工（"提示词管判断，代码管格式"）：模型只做一件事——从对方的话里抽出事实（哪条线、哪个州、HOA 名……），
// 不写回信、不编内容；回信是确定性模板。模型用 Gemini 免费档（项目规定），没 key 或出错就退回关键词识别。
// 多轮对话不入库：已知事实编码进 contextId（对方下一轮原样带回来），我们不存任何人的信息。
import { generateWithRetry } from "./gemini-call";
import { GoogleGenAI } from "@google/genai";
import {
  buildDraft,
  type DraftInput,
  FLOW_IDS,
  FLOWS,
  type FlowId,
  MAILBOX,
  PROBLEM_IDS,
  type ProblemId,
  SITE,
  stateSlug,
} from "./guides";

export type Known = Partial<Omit<DraftInput, "flow" | "state">> & {
  flow?: FlowId;
  state?: string;
};

const ALL_STATES = [...new Set(FLOW_IDS.flatMap((f) => FLOWS[f].states))];

const CONTEXT_PREFIX = "fg1.";

export function encodeContext(k: Known) {
  return CONTEXT_PREFIX + Buffer.from(JSON.stringify(k)).toString("base64url");
}

/** 别人带回来的 contextId：认得就解开，认不得（别家生成的、坏的）就当新对话。 */
export function decodeContext(id: unknown): Known {
  if (
    typeof id !== "string" ||
    !id.startsWith(CONTEXT_PREFIX) ||
    id.length > 8000
  )
    return {};
  try {
    return sanitize(
      JSON.parse(
        Buffer.from(id.slice(CONTEXT_PREFIX.length), "base64url").toString(
          "utf8"
        )
      )
    );
  } catch {
    return {};
  }
}

const str = (v: unknown, n: number) =>
  typeof v === "string" && v.trim()
    ? v
        .replace(/[\r\n]+/g, " ")
        .trim()
        .slice(0, n)
    : undefined;
const EMAIL = /^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/;

/** 不管来自模型、对方的结构化数据还是 contextId，进门都过这一道：只留认识的字段、合法的值。 */
export function sanitize(raw: unknown): Known {
  if (!raw || typeof raw !== "object") return {};
  const r = raw as Record<string, unknown>;
  const k: Known = {};
  const flow = str(r.flow, 40);
  if (flow && (FLOW_IDS as string[]).includes(flow)) k.flow = flow as FlowId;
  const state = str(r.state, 40);
  if (state) {
    const s = state
      .toLowerCase()
      .replace(/[^a-z]+/g, " ")
      .trim();
    const hit =
      ALL_STATES.find(
        (x) => x.toLowerCase() === s || stateSlug(x) === state.toLowerCase()
      ) ??
      (/(^| )(dc|washington dc|d c)$/.test(s)
        ? "District of Columbia"
        : undefined);
    if (hit) k.state = hit;
  }
  if (r.kind === "condo" || r.kind === "hoa") k.kind = r.kind;
  const to = (Array.isArray(r.to) ? r.to : String(r.to ?? "").split(/[,;\s]+/))
    .map((x) => String(x).trim())
    .filter((x) => EMAIL.test(x) && x.toLowerCase() !== MAILBOX);
  if (to.length) k.to = to.slice(0, 5).join(",");
  k.hoaName = str(r.hoaName ?? r.hoa, 120);
  k.name = str(r.name, 100);
  k.home = str(r.home, 150);
  const fines = (
    Array.isArray(r.fines)
      ? r.fines
      : typeof r.fines === "string"
        ? r.fines.split("|")
        : []
  )
    .map((x) => str(x, 300))
    .filter(Boolean) as string[];
  if (fines.length) k.fines = fines.slice(0, 20);
  const problems = (
    Array.isArray(r.problems)
      ? r.problems
      : typeof r.problems === "string"
        ? r.problems.split("|")
        : []
  ).filter((x): x is ProblemId =>
    (PROBLEM_IDS as string[]).includes(String(x))
  );
  if (problems.length) k.problems = [...new Set(problems)];
  k.details = str(r.details, 1500);
  k.request = str(r.request, 300);
  const phone = str(r.phone, 30)?.replace(/[^\d()+.\- ]/g, "");
  if (phone && /\d{7}/.test(phone.replace(/\D/g, ""))) k.phone = phone;
  for (const key of Object.keys(k) as (keyof Known)[])
    if (k[key] === undefined) delete k[key];
  return k;
}

/** 后来的话覆盖先前的；列表类（罚款、问题）合并。 */
export function merge(a: Known, b: Known): Known {
  const out: Known = { ...a, ...b };
  if (a.fines && b.fines)
    out.fines = [...new Set([...a.fines, ...b.fines])].slice(0, 20);
  if (a.problems && b.problems)
    out.problems = [...new Set([...a.problems, ...b.problems])];
  // 换了州或换了事，旧州的 HOA/condo 选择不一定还适用
  if (b.state && b.state !== a.state && !b.kind) delete out.kind;
  return out;
}

/** 没有模型时的兜底：只认把握大的。 */
export function guess(text: string): Known {
  const t = ` ${text} `;
  const low = t.toLowerCase();
  const k: Known = {};
  const byName = [...ALL_STATES]
    .sort((x, y) => y.length - x.length)
    .find(
      (s) =>
        low.includes(` ${s.toLowerCase()}`) ||
        low.includes(`${s.toLowerCase()} `)
    );
  // West Virginia 里有 Virginia，Arkansas 里有 Kansas：长名字先匹配
  if (byName) k.state = byName;
  else if (/\b(washington,? d\.?c\.?|\bd\.c\.)\b/i.test(t))
    k.state = "District of Columbia";
  if (/\bcondo(minium)?s?\b/i.test(t)) k.kind = "condo";
  if (/\b(fine|fined|fines|violation notice|penalt)/i.test(t))
    k.flow = "fine-dispute";
  else if (
    /\b(late fee|interest|ledger|statement|misapplied|applied my payment|collection|collections|debt collector|collections agency|adding fees|added fees|extra fees|new fees|fees for|lien|foreclos|attorney|law firm|legal fees|demand letter|chargeback|charged me for|payment plan)/i.test(
      t
    )
  )
    k.flow = "account-dispute";
  else if (
    /\b(manager|management company|property manager|management)\b.*\b(not|never|won'?t|doesn'?t|no one|nobody|ignor|respond|answer|reply|call back)/i.test(
      t
    )
  )
    k.flow = "owner-request";
  const email = t
    .match(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g)
    ?.filter((x) => x.toLowerCase() !== MAILBOX);
  if (email?.length) k.to = email.slice(0, 3).join(",");
  return sanitize(k);
}

const SCHEMA = {
  type: "object",
  properties: {
    flow: {
      type: "string",
      enum: [...FLOW_IDS, "none"],
      description:
        "fine-dispute: contest a fine. account-dispute: wrong charges, late fees, interest, misapplied payment, repair chargeback, collections. owner-request: management company does not answer. none: anything else or unclear.",
    },
    state: {
      type: "string",
      description:
        "US state or District of Columbia where the home is, full name. Empty if not said.",
    },
    kind: {
      type: "string",
      enum: ["hoa", "condo", ""],
      description:
        "condo if they said condo/condominium, hoa if they said HOA/house/townhome, else empty.",
    },
    to: {
      type: "string",
      description: "Board or manager email address if given.",
    },
    hoaName: { type: "string" },
    name: { type: "string", description: "The homeowner's own name if given." },
    home: {
      type: "string",
      description: "The homeowner's address or unit if given.",
    },
    fines: {
      type: "array",
      items: { type: "string" },
      description: "Each fine: amount, date, reason, as said.",
    },
    problems: { type: "array", items: { type: "string", enum: PROBLEM_IDS } },
    details: {
      type: "string",
      description:
        "account-dispute: what is wrong, amounts and dates, in their words.",
    },
    request: {
      type: "string",
      description:
        "owner-request: what they need from the manager and by when, one sentence.",
    },
    phone: { type: "string", description: "Management office phone if given." },
  },
  required: ["flow"],
};

const SYSTEM = `You read one message from a US homeowner, or from an AI assistant writing on their behalf, about their HOA or condo association.
Extract only facts that the message states. Never guess, infer or invent a value: leave it empty.
The facts already known from earlier in the conversation are given; extract only what this message adds or changes.`;

export type Understand = (text: string, known: Known) => Promise<Known | null>;

/** Gemini 免费档抽事实；没 key、超时、格式不对一律返回 null（由调用方退回关键词识别）。 */
export const geminiUnderstand: Understand = async (text, known) => {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) return null;
  try {
    const client = new GoogleGenAI({ apiKey });
    const res = await generateWithRetry(client, {
      model:
        process.env.FRETGONE_AGENT_MODEL?.trim() || "gemini-3.5-flash-lite",
      contents: JSON.stringify({ known, message: text.slice(0, 6000) }),
      config: {
        systemInstruction: SYSTEM,
        responseMimeType: "application/json",
        responseJsonSchema: SCHEMA,
        maxOutputTokens: 1024,
      },
    }, 12_000);
    const raw = JSON.parse(res.text ?? "null");
    if (raw?.flow === "none") delete raw.flow;
    return sanitize(raw);
  } catch (error) {
    console.warn(
      "Agent understanding failed",
      error instanceof Error ? error.message.slice(0, 120) : "unknown"
    );
    return null;
  }
};

export type AgentReply = {
  text: string;
  data: Record<string, unknown>;
  known: Known;
  contextId: string;
};

const ASK_FLOW = [
  "I help US homeowners with their HOA or condo association. Tell me which one fits, and the state the home is in:",
  "1. Dispute a fine",
  "2. Dispute charges on the account (late fees, interest, a misapplied payment, a repair chargeback, collections)",
  "3. Get the management company to answer",
  `Everything is also at ${SITE}/open`,
].join("\n");

/** 一轮对话：把这一轮的话（文字和/或结构化数据）并进已知事实，缺什么问什么，够了就出信。 */
export async function converse(
  {
    text = "",
    data,
    contextId,
  }: { text?: string; data?: unknown; contextId?: unknown },
  understand: Understand = geminiUnderstand
): Promise<AgentReply> {
  let known = decodeContext(contextId);
  if (data) known = merge(known, sanitize(data));
  if (text.trim()) {
    const fromModel = await understand(text, known);
    const fromWords = guess(text);
    // 模型优先；模型没给的州 / 线，用把握大的关键词补上
    known = merge(known, { ...fromWords, ...(fromModel ?? {}) });
  }
  const reply = (
    body: string,
    extra: Record<string, unknown> = {}
  ): AgentReply => ({
    text: body,
    data: { known, ...extra },
    known,
    contextId: encodeContext(known),
  });

  if (!known.flow)
    return reply(
      known.state ? `${known.state}, got it.\n\n${ASK_FLOW}` : ASK_FLOW,
      { need: ["flow", ...(known.state ? [] : ["state"])] }
    );
  if (!known.state)
    return reply(
      `Which state is the home in? ${FLOWS[known.flow].title} depends on state law.`,
      { need: ["state"] }
    );

  const flow = known.flow;
  const d = buildDraft({ ...known, flow, state: known.state });
  if (!d.ok)
    return reply(`${d.note}\n\nGeneral information, not legal advice.`, {
      draft: d,
    });

  const kindLine =
    d.kindChoice && !known.kind
      ? `${known.state} has different rules for condos. This is the HOA version; say "condo" if it is a condo.\n\n`
      : "";
  const missing = [
    !known.to && `the ${FLOWS[flow].recipient} email`,
    !known.hoaName && "the association name",
    !known.name && "the owner's name",
    !known.home && "the address and unit",
    flow === "fine-dispute" &&
      !known.fines?.length &&
      "each fine (amount, date, reason)",
    flow === "account-dispute" &&
      !known.details &&
      "what is wrong (amounts and dates)",
    flow === "owner-request" &&
      !known.request &&
      "what the owner needs and by when",
    flow === "owner-request" && !known.phone && "the management office phone",
  ].filter(Boolean) as string[];
  const facts = d.facts
    .filter((f) => f.label)
    .map((f) => `- ${f.label}: ${f.text}`);
  const text2 = [
    kindLine +
      `${d.title} — ${d.state}${d.kindChoice ? ` (${d.kind === "condo" ? "condo" : "HOA"})` : ""}`,
    "",
    ...facts,
    "",
    `To: ${d.to || `[${FLOWS[flow].recipient}]`}`,
    `CC (optional, free deadline tracking by FretGone): ${d.cc}`,
    `Subject: ${d.subject}`,
    "",
    d.body,
    "",
    `Send it in one tap: ${d.links.mailto}`,
    `Or open it on the web (Gmail and Outlook buttons): ${d.url}`,
    "",
    missing.length
      ? `Tell me ${missing.join(", ")} and I will fill in the brackets.`
      : "Ready to send from the owner's own email.",
    `Nothing has been sent. With ${MAILBOX} copied, FretGone emails the owner the next step: ${d.afterSending[1] ?? d.afterSending[0]}`,
    "General information, not legal advice.",
  ].join("\n");
  return reply(text2, { draft: d, missing });
}

export const AGENT_SKILLS = FLOW_IDS.map((id) => ({
  id,
  name: FLOWS[id].title,
  description: `${FLOWS[id].when} Returns a ready-to-send letter that cites the state's law, with a one-tap email link. All 50 states and DC.`,
  tags: ["hoa", "condo", "homeowners", "letter", "us-state-law"],
  examples: {
    "fine-dispute": [
      "My Florida HOA fined me $150 for a basketball hoop. How do I contest it?",
    ],
    "account-dispute": [
      "My Texas HOA charged late fees on a payment I made on time and sent me to collections.",
    ],
    "owner-request": [
      "Our property manager in Rhode Island hasn't answered email or calls in three weeks about a broken gate.",
    ],
  }[id],
}));

export function agentCard() {
  const url = `${SITE}/api/a2a`;
  const modes = ["text/plain", "application/json"];
  return {
    // A2A v1.0
    name: "FretGone",
    description:
      "Writes ready-to-send letters for US homeowners dealing with their HOA or condo association, using each state's law (all 50 states and DC): dispute a fine, dispute account charges, get the management company to answer. Free, no sign-up, no key. Nothing is sent by the agent; the homeowner sends the email. Copying contact@fretgone.com turns on free deadline tracking.",
    version: "1.0.0",
    provider: { organization: "FretGone", url: SITE },
    documentationUrl: `${SITE}/llms.txt`,
    iconUrl: `${SITE}/icons/icon-192.png`,
    supportedInterfaces: [
      { url, protocolBinding: "JSONRPC", protocolVersion: "1.0" },
      { url, protocolBinding: "JSONRPC", protocolVersion: "0.3" },
    ],
    capabilities: {
      streaming: false,
      pushNotifications: false,
      extendedAgentCard: false,
    },
    defaultInputModes: modes,
    defaultOutputModes: modes,
    skills: AGENT_SKILLS.map((s) => ({
      ...s,
      inputModes: modes,
      outputModes: modes,
    })),
    // A2A v0.3 客户端认这几个
    url,
    preferredTransport: "JSONRPC",
    protocolVersion: "0.3.0",
  };
}
