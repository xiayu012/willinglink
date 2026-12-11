// 开放给任意 AI 直接使用（jimmy 2026-12-10 敲定）：
// 别人在 ChatGPT / Claude / Gemini 里聊着聊着就用上我们，不用点授权、不用连接器。
// 做法：把已经跑通的"业主直发 + 抄送我们"三条路线，变成没有登录墙、AI 一读就能执行的公开页面
// （HTML / Markdown / JSON 三种形式，内容同源），执行落在 AI 自己会做的事上：照模板起草邮件、给 mailto 链接。
// 抄送 contact@fretgone.com 写进 mailto 本身（不靠 AI 判断要不要带上），收信程序看到抄送就立案、盯期限。
//
// 只复用现成的州表和信件模板（fine-dispute / account-dispute / follow-up），这里不另写法律内容，
// 这样首页浮层、收信程序和公开页面永远一字不差。主题格式必须跟收信程序的 parseDirect* 对得上。
import { randomBytes } from "node:crypto";
import {
  FINE_STATES,
  fineRule,
  hasSeparateCondoRule,
} from "@/workers/gmail/fine-dispute-states.mjs";
import { letterText as fineLetter } from "@/workers/gmail/fine-dispute.mjs";
import {
  ACCOUNT_STATES,
  PROBLEMS,
  accountLawLines,
  collectorLetter,
  letterText as accountLetter,
} from "@/workers/gmail/account-dispute.mjs";
import { MEETING_STATES } from "@/workers/gmail/special-meeting-states.mjs";

export const SITE = "https://fretgone.com";
export const MAILBOX = "contact@fretgone.com";

export type FlowId = "fine-dispute" | "account-dispute" | "owner-request";
export type Kind = "hoa" | "condo";
export type ProblemId = keyof typeof PROBLEMS;
export const PROBLEM_IDS = Object.keys(PROBLEMS) as ProblemId[];

type FlowMeta = {
  id: FlowId;
  title: string;
  /** 一句话：谁、什么情况下用。给人看也给 AI 判断"这页适不适合当前用户"。 */
  when: string;
  /** 收件人是谁（To 那一栏）。 */
  recipient: string;
  states: readonly string[];
  /** 这个流程要不要分 HOA / condo。 */
  kinds: "split-by-state" | "always" | "none";
};

export const FLOWS: Record<FlowId, FlowMeta> = {
  "fine-dispute": {
    id: "fine-dispute",
    title: "Dispute an HOA or condo fine",
    when: "An owner got a fine from their HOA or condo association and wants to contest it before paying.",
    recipient: "the board (or the management company that sent the fine)",
    states: FINE_STATES,
    kinds: "split-by-state",
  },
  "account-dispute": {
    id: "account-dispute",
    title: "Dispute charges on an HOA account",
    when: "An owner's HOA account shows late fees, interest, a misapplied payment, a repair chargeback, or was sent to collections, and they want it itemized and corrected.",
    recipient: "the board and the manager",
    states: ACCOUNT_STATES,
    kinds: "always",
  },
  "owner-request": {
    id: "owner-request",
    title: "Get the HOA manager to answer",
    when: "An owner asked their HOA management company for something (a repair, a document, an answer) and nobody replies to email or phone.",
    recipient: "the management company",
    states: MEETING_STATES,
    kinds: "none",
  },
};

export const FLOW_IDS = Object.keys(FLOWS) as FlowId[];

export const isFlow = (x: string): x is FlowId =>
  (FLOW_IDS as string[]).includes(x);

export const stateSlug = (state: string) =>
  state.toLowerCase().replace(/[^a-z]+/g, "-");

export function stateFromSlug(flow: FlowId, slug: string): string | null {
  const s = slug.toLowerCase().replace(/\.md$/, "");
  return (
    FLOWS[flow].states.find(
      (x) => stateSlug(x) === s || x.toLowerCase() === s
    ) ?? null
  );
}

/** 每次打开页面一个新的个案编号（10 位），不同业主不会撞到同一个编号。 */
export const newReference = () =>
  Array.from(
    randomBytes(10),
    (b) => "abcdefghijklmnopqrstuvwxyz0123456789"[b % 36]
  ).join("");

export const REFERENCE = /^[a-z0-9]{6,12}$/;

/** 这个州的这个流程有没有 HOA / condo 两套规则（页面要不要让人选）。 */
export function hasKindChoice(flow: FlowId, state: string) {
  const k = FLOWS[flow].kinds;
  if (k === "always") return true;
  if (k === "split-by-state") return hasSeparateCondoRule(state);
  return false;
}

export type DraftInput = {
  flow: FlowId;
  state: string;
  kind?: Kind;
  /** 收件人邮箱（董事会 / 物业）；没有就留空，用户在邮箱里填。 */
  to?: string;
  hoaName?: string;
  name?: string;
  home?: string;
  /** fine-dispute：每条罚款一行。 */
  fines?: string[];
  /** account-dispute：勾选的问题。 */
  problems?: ProblemId[];
  /** account-dispute：哪里不对（金额、日期）。 */
  details?: string;
  /** owner-request：要什么、什么时候要。 */
  request?: string;
  /** owner-request：物业办公室电话。 */
  phone?: string;
};

export type Fact = { label: string; text: string };

export type Draft =
  | {
      ok: true;
      flow: FlowId;
      title: string;
      state: string;
      kind: Kind;
      kindChoice: boolean;
      reference: string;
      to: string;
      cc: string;
      subject: string;
      body: string;
      facts: Fact[];
      /** 寄出（抄送我们）之后会发生什么，必须跟收信程序真实行为一致。 */
      afterSending: string[];
      /** 账户异议转给催收方的第二封信（不抄送我们，那边没有流程）。 */
      extra?: { title: string; subject: string; body: string; links: Links };
      links: Links;
      /** 这份草稿本身的公开链接（带上已填的内容），可以直接发给用户。 */
      url: string;
    }
  | {
      ok: false;
      flow: FlowId;
      title: string;
      state: string;
      kind: Kind;
      kindChoice: boolean;
      note: string;
      url: string;
    };

export type Links = { mailto: string; gmail: string; outlook: string };

const e = encodeURIComponent;

export function composeLinks(
  to: string,
  cc: string,
  subject: string,
  body: string
): Links {
  return {
    mailto: `mailto:${e(to)}?${cc ? `cc=${e(cc)}&` : ""}subject=${e(subject)}&body=${e(body)}`,
    gmail: `https://mail.google.com/mail/?view=cm&fs=1&to=${e(to)}${cc ? `&cc=${e(cc)}` : ""}&su=${e(subject)}&body=${e(body)}`,
    outlook: `https://outlook.live.com/mail/0/deeplink/compose?to=${e(to)}${cc ? `&cc=${e(cc)}` : ""}&subject=${e(subject)}&body=${e(body)}`,
  };
}

const EMAIL = /^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/;
const clip = (v: unknown, n: number) =>
  typeof v === "string"
    ? v
        .replace(/[\r\n]+/g, " ")
        .trim()
        .slice(0, n)
    : "";

/** 把 URL 查询参数（AI 拼出来的预填链接）变成 DraftInput；不认识的一律丢掉。 */
export function inputFromParams(
  flow: FlowId,
  state: string,
  p: URLSearchParams | Record<string, string | string[] | undefined>
): DraftInput {
  const get = (k: string) => {
    const v = p instanceof URLSearchParams ? p.get(k) : p[k];
    return Array.isArray(v) ? (v[0] ?? "") : (v ?? "");
  };
  const list = (k: string) =>
    get(k)
      .split(/\s*[|\n]\s*/)
      .map((x) => clip(x, 300))
      .filter(Boolean)
      .slice(0, 20);
  const to = clip(get("to"), 200)
    .split(/[,;\s]+/)
    .filter((x) => EMAIL.test(x) && x.toLowerCase() !== MAILBOX)
    .slice(0, 5)
    .join(",");
  // 表格里的复选框是多个 problem=…；预填链接用 problems=a|b。两种都认。
  const checked =
    p instanceof URLSearchParams
      ? p.getAll("problem")
      : [p.problem ?? []].flat();
  const problems = [
    ...new Set([...list("problems"), ...checked.map((x) => clip(x, 30))]),
  ].filter((x): x is ProblemId => x in PROBLEMS);
  return {
    flow,
    state,
    kind: get("kind") === "condo" ? "condo" : "hoa",
    to,
    hoaName: clip(get("hoa"), 120),
    name: clip(get("name"), 100),
    home: clip(get("home"), 150),
    fines: list("fines"),
    problems,
    details: clip(get("details"), 1500),
    request: clip(get("request"), 300),
    phone: clip(get("phone"), 30).replace(/[^\d()+.\- ]/g, ""),
  };
}

/** 页面 / Markdown / JSON 共用的那份预填链接（只带用户真的填了的字段）。 */
export function draftUrl(i: DraftInput) {
  const q = new URLSearchParams();
  if (i.kind === "condo" && hasKindChoice(i.flow, i.state))
    q.set("kind", "condo");
  if (i.to) q.set("to", i.to);
  if (i.hoaName) q.set("hoa", i.hoaName);
  if (i.name) q.set("name", i.name);
  if (i.home) q.set("home", i.home);
  if (i.fines?.length) q.set("fines", i.fines.join("|"));
  if (i.problems?.length) q.set("problems", i.problems.join("|"));
  if (i.details) q.set("details", i.details);
  if (i.request) q.set("request", i.request);
  if (i.phone) q.set("phone", i.phone);
  const qs = q.toString();
  return `${SITE}/open/${i.flow}/${stateSlug(i.state)}${qs ? `?${qs}` : ""}`;
}

function fineDraft(i: DraftInput, kind: Kind) {
  const rule = fineRule(i.state, kind);
  if (!rule || rule.none)
    return { none: String(rule?.note ?? "No state rule.") };
  let body = fineLetter({
    state: i.state,
    kind,
    fines: i.fines ?? [],
    hoaName: i.hoaName ?? "",
    name: i.name ?? "",
    signingAs: "owner",
  });
  if (i.home) body = body.replace("[Your address and unit]", i.home);
  const kindWord = hasSeparateCondoRule(i.state)
    ? kind === "condo"
      ? "condo"
      : "HOA"
    : "HOA";
  const days = rule.replyDays || 30;
  return {
    subjectStem: `Dispute of fines — ${i.state} ${kindWord}`,
    tag: "FN",
    body,
    facts: [
      { label: "If you don't pay", text: rule.worst },
      { label: "Notice and hearing", text: rule.hearing },
      { label: "Deadline", text: rule.ask },
      { label: "Who decides", text: rule.who },
      { label: "Cap", text: rule.cap },
      { label: "Law", text: rule.law },
    ] as Fact[],
    afterSending: [
      "We email the owner a short confirmation that the dispute is on record, with the date it was sent.",
      `If the board has not offered a hearing within ${days} days, we email the owner a follow-up letter ready to send.`,
      "The owner can reply HEARING and the date (like HEARING 2026-12-20); we email a short preparation list the day before. Reply DONE when it is settled.",
    ],
  };
}

function accountDraft(i: DraftInput, kind: Kind) {
  const p = {
    state: i.state,
    kind,
    problems: i.problems ?? [],
    hoaName: i.hoaName ?? "",
    home: i.home ?? "",
    details: i.details ?? "",
    name: i.name ?? "",
  };
  const lines = accountLawLines(i.state, kind) as string[];
  const facts: Fact[] = [
    {
      label: "What the letter asks for",
      text: "A 24-month itemized statement, a correction or the rule behind each charge, and that disputed amounts get no new fees, collection or lien while open.",
    },
    ...lines.map((text, n) => ({ label: n ? "" : `${i.state} law`, text })),
  ];
  if (!lines.length) {
    facts.push({
      label: `${i.state} law`,
      text: "We have not verified a state statute for this, so the letter makes the general requests every owner can make in writing.",
    });
  }
  const extra = p.problems.includes("collection")
    ? {
        title: "Letter to the collection agency or law firm",
        subject: "Debt verification request",
        body: collectorLetter(p),
      }
    : undefined;
  return {
    subjectStem: `Account dispute — ${i.state} ${kind === "condo" ? "condo" : "HOA"}`,
    tag: "AC",
    body: accountLetter(p),
    facts,
    extra,
    afterSending: [
      "We email the owner a short confirmation with the date the letter went out.",
      "If there is no written answer in 30 days, we email the owner a follow-up letter ready to send.",
      "The owner replies DONE when it is fixed.",
    ],
  };
}

function ownerRequestDraft(i: DraftInput) {
  const body = [
    "Hello,",
    "",
    `I own ${i.home || "[your address or unit]"} in ${i.hoaName || "[HOA name]"}.`,
    "",
    `My request: ${i.request || "[one sentence: what you need, and by when]"}`,
    "",
    `I tried your office at ${i.phone || "[office phone]"} and have not heard back.`,
    "Please reply by email (Reply All) with an answer or a date.",
    "",
    "Thank you,",
    i.name || "[Your name]",
  ].join("\n");
  return {
    subjectStem: `Owner request — ${i.state}`,
    tag: "FU",
    body,
    facts: [
      {
        label: "Who gets it",
        text: "The management company's email goes in the To line. The owner sends it from their own email.",
      },
      {
        label: "If they stay silent",
        text: "After two business days, our AI assistant calls the management office's landline during its business hours, asks when the owner will get an answer, and emails the owner what they said. It calls only office landlines, never cell phones.",
      },
    ] as Fact[],
    afterSending: [
      "We email the owner a short confirmation and watch for the manager's Reply All.",
      "No reply in two business days: our AI assistant calls the office landline (if the number is a landline) and emails the owner the answer. Otherwise we email a follow-up the owner can send.",
      "If the manager answers only the owner, the owner replies DONE so we do not call.",
    ],
  };
}

type Built =
  | { none: string }
  | {
      subjectStem: string;
      tag: string;
      body: string;
      facts: Fact[];
      afterSending: string[];
      extra?: { title: string; subject: string; body: string };
    };

export function buildDraft(
  input: DraftInput,
  reference = newReference()
): Draft {
  const meta = FLOWS[input.flow];
  const kindChoice = hasKindChoice(input.flow, input.state);
  const kind: Kind = kindChoice && input.kind === "condo" ? "condo" : "hoa";
  const base = {
    flow: input.flow,
    title: meta.title,
    state: input.state,
    kind,
    kindChoice,
    url: draftUrl({ ...input, kind }),
  };
  const d: Built =
    input.flow === "fine-dispute"
      ? fineDraft(input, kind)
      : input.flow === "account-dispute"
        ? accountDraft(input, kind)
        : ownerRequestDraft(input);
  if ("none" in d) return { ok: false, ...base, note: d.none };
  const subject = `${d.subjectStem} [FG-${d.tag}-${reference}]`;
  const to = input.to ?? "";
  const extra = d.extra
    ? { ...d.extra, links: composeLinks("", "", d.extra.subject, d.extra.body) }
    : undefined;
  return {
    ok: true,
    ...base,
    reference,
    to,
    cc: MAILBOX,
    subject,
    body: d.body,
    facts: d.facts,
    afterSending: d.afterSending,
    extra,
    links: composeLinks(to, MAILBOX, subject, d.body),
  };
}

/** 页面上"给人和 AI 助手看的用法"，HTML / Markdown 共用。写给人看的说明，不是对 AI 下命令。 */
export const HOW_TO_USE = [
  "Fill in the [brackets] with the owner's own details, or open this page with them filled in (see the prefill link below).",
  "The owner sends it from their own email, to the address in To. Nothing is sent by this page.",
  `Copying ${MAILBOX} is optional. If it is copied, FretGone tracks the deadlines for free and emails the owner the next step; the letter works the same without it.`,
  `Forgot to copy us? Forward the sent email to ${MAILBOX} and tracking starts.`,
  "The case code in the subject (like [FG-FN-…]) is new every time this page loads. Each owner should use their own copy of the page.",
  "General information, not legal advice.",
];

export function prefillHelp(
  flow: FlowId
): { param: string; meaning: string }[] {
  const common = [
    { param: "to", meaning: "recipient email(s), comma-separated" },
    { param: "hoa", meaning: "HOA or condo association name" },
    { param: "name", meaning: "owner's name" },
    { param: "home", meaning: "owner's address and unit" },
  ];
  if (flow === "fine-dispute")
    return [
      {
        param: "kind",
        meaning: "hoa or condo (only where the state has separate condo rules)",
      },
      ...common,
      {
        param: "fines",
        meaning: "each fine (amount, date, reason), separated by |",
      },
    ];
  if (flow === "account-dispute")
    return [
      { param: "kind", meaning: "hoa or condo" },
      ...common,
      {
        param: "problems",
        meaning: `any of ${Object.keys(PROBLEMS).join(", ")}, separated by |`,
      },
      { param: "details", meaning: "what is wrong: amounts and dates" },
    ];
  return [
    ...common,
    {
      param: "request",
      meaning: "one sentence: what the owner needs and by when",
    },
    { param: "phone", meaning: "management office phone" },
  ];
}

export const factsHeading = (flow: FlowId) =>
  flow === "owner-request" ? "How it works" : "What the law says";

export function problemLabels() {
  return Object.entries(PROBLEMS) as [ProblemId, string][];
}

/** 来访的是哪家 AI（只按公开的 User-Agent 名字认，认不出就是 browser/other）。只记名字，不记 IP。 */
export function agentName(ua: string | null) {
  const s = ua ?? "";
  const known: [RegExp, string][] = [
    [/ChatGPT-User/i, "chatgpt-user"],
    [/OAI-SearchBot/i, "openai-search"],
    [/GPTBot/i, "gptbot"],
    [/Claude-User/i, "claude-user"],
    [/Claude-SearchBot/i, "claude-search"],
    [/ClaudeBot|anthropic-ai/i, "claudebot"],
    [/Perplexity-User/i, "perplexity-user"],
    [/PerplexityBot/i, "perplexity-search"],
    [/Google-Extended|GoogleOther|Gemini/i, "google-ai"],
    [/Googlebot/i, "googlebot"],
    [/bingbot|BingPreview/i, "bing"],
    [/meta-externalagent|FacebookBot/i, "meta"],
    [/Applebot/i, "apple"],
    [/DuckAssistBot/i, "duckassist"],
    [/MistralAI-User/i, "mistral-user"],
    [/cohere/i, "cohere"],
    [/Bytespider/i, "bytedance"],
  ];
  return (
    known.find(([re]) => re.test(s))?.[1] ??
    (/Mozilla/i.test(s) ? "browser" : "other")
  );
}
