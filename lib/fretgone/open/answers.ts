// 固定答案页（jimmy 施工清单第 2 项）：一个问题一个网址，拿来分享、给搜索引擎收。
// 这里不写法律内容：整段话用 guides.ts 里查过的同一份事实拼出来，州表改了这页跟着改。
// 州表里没依据的州不出页：罚款看有没有信可写，账户收费看有没有核过的州法。
// 催管理公司回话各州一字不差，所以只出一页，不做几十个一样的页面。
import { buildDraft, FLOWS, type FlowId, inputFromParams, MAILBOX, SITE, stateSlug } from "./guides";

export type Answer = {
  slug: string;
  question: string;
  paragraph: string;
  /** 法条单独一行；引注写在句子里的那类没有。 */
  law: string;
  condo: boolean;
  url: string;
  letter: string;
  letterText: string;
  description: string;
};

const lowerFirst = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);

function draft(flow: FlowId, state: string) {
  const d = buildDraft(inputFromParams(flow, state, {}));
  return d.ok ? d : null;
}

function page(slug: string, rest: Omit<Answer, "slug" | "url">): Answer {
  return { slug, url: `${SITE}/answers/${slug}`, ...rest };
}

function finePage(state: string): Answer | null {
  const d = draft("fine-dispute", state);
  if (!d) return null;
  const fact = (label: string) => d.facts.find((f) => f.label === label)?.text ?? "";
  const notice = fact("Notice and hearing");
  const steps = notice.replace(/^(Yes|Partly)\. /, "");
  const lead = !notice.startsWith("Yes. ")
    ? `Yes, but the law puts limits on how. ${steps}`
    : /^(You|Your|The) /.test(steps)
      ? `Yes, but ${lowerFirst(steps)}`
      : `Yes, but there are steps first. ${steps}`;
  const deadline = fact("Deadline");
  return page(`${stateSlug(state)}-hoa-fine`, {
    question: `Can my ${state} HOA fine me?`,
    paragraph: [
      lead,
      deadline.startsWith("The law does not set") ? `Deadline: ${deadline}` : deadline,
      `Who decides: ${fact("Who decides")}`,
      `Fine cap: ${fact("Cap")}`,
      fact("If you don't pay"),
    ].join(" "),
    law: fact("Law"),
    condo: d.kindChoice,
    letter: `/open/fine-dispute/${stateSlug(state)}`,
    letterText: "Got a fine? Get the free letter to contest it",
    description: `${state} HOA fines: notice, hearing, who decides, the cap, and a free letter to contest one.`,
  });
}

function lateFeePage(state: string): Answer | null {
  const d = draft("account-dispute", state);
  if (!d) return null;
  const [ask, ...rules] = d.facts;
  if (!ask || rules.some((f) => f.text.startsWith("We have not verified"))) return null;
  return page(`${stateSlug(state)}-hoa-late-fees`, {
    question: `What can my ${state} HOA charge me for late dues?`,
    paragraph: `${rules.map((f) => f.text).join(" ")} If a charge looks wrong, you can ask for it in writing. Our free letter asks for ${lowerFirst(ask.text)}`,
    law: "",
    condo: d.kindChoice,
    letter: `/open/account-dispute/${stateSlug(state)}`,
    letterText: "Charged too much? Get the free letter to dispute it",
    description: `${state} HOA late fees and charges: what state law says, and a free letter to dispute a charge.`,
  });
}

function managerPage(): Answer | null {
  // 事实不分州，取哪个州都一样。
  const d = draft("owner-request", FLOWS["owner-request"].states[0]);
  const silent = d?.facts.find((f) => f.label === "If they stay silent")?.text;
  if (!silent) return null;
  return page("hoa-manager-not-answering", {
    question: "How do I get my HOA manager to answer?",
    paragraph: `Put it in writing: email the management company from your own address and copy ${MAILBOX}. If they stay silent, ${lowerFirst(silent).replace("when the owner will", "when you will").replace("emails the owner", "emails you")}`,
    law: "",
    condo: false,
    letter: "/open/owner-request",
    letterText: "Get the free letter to your manager",
    description: "Your HOA management company is not answering: what to send, and who follows up if they stay silent.",
  });
}

export const ANSWERS: Answer[] = [
  ...FLOWS["fine-dispute"].states.map(finePage),
  ...FLOWS["account-dispute"].states.map(lateFeePage),
  managerPage(),
].filter((a): a is Answer => a !== null);

export const answerFor = (slug: string) => ANSWERS.find((a) => a.slug === slug) ?? null;
