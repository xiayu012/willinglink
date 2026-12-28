// 我们代寄过的信有了回复、或过了答复日，AI 在原对话里写了下一步（jimmy 2026-12-27：本人也只回一个 YES 就寄）。
// 模型不决定寄给谁：收件地址、名字、本人邮箱只取他上次点头寄出的那封存稿，对方回信里写什么都改不了。
// 这一步他只收一封邮件：能寄的是确认信（AI 的话在信上面，回 YES 才寄）；有空格没填或起不了草稿的，是一封说明。
import { isChinese } from "@/workers/gmail/talk-language.mjs";
import { escalationTag } from "@/workers/gmail/thread-tags.mjs";
import type { BrainReply } from "../brain";
import { mailLetter, UNCHECKED } from "../web-path";
import { linesInLetter } from "../check-list";
import { beforeLetter, notSent, signedBy } from "./connect";
import { live, run, type Deps, type Draft } from "./send-letter";

export type NextDeps = Deps & { sent: (caseRef: string) => Promise<Draft | undefined> };

export async function sendNext(reply: BrainReply, { caseRef, team, unchecked = false, check = [] }: { caseRef: string; team: boolean; unchecked?: boolean; check?: string[] }, deps: NextDeps = liveNext): Promise<{ reply: BrainReply; mailed: boolean }> {
  const last = await deps.sent(caseRef).catch(() => undefined);
  if (!last) return { reply, mailed: false };
  const clean: BrainReply = { ...reply, send: undefined };
  const { own, others = [], talk } = mailLetter(clean.text, clean.steps.includes("chat-road"));
  const zh = isChinese(last.letter) || isChinese(talk);
  // 信没核对成：talk 开头已经有那句提示，确认信里挪到 YES 说明上面。
  const words = talk.replace(/\u2063/g, "").replace(UNCHECKED.zh, "").replace(UNCHECKED.en, "").trim() + others.map((x) => `\n\n-----\nSubject: ${x.subject}\n\n${x.body}`).join("");
  let got: Record<string, unknown> = {};
  const letter = own ? signedBy(own.body, last.name) : "";
  if (own) {
    const said = [last.email, ...last.to].join(" ");
    got = await run({ to: last.to, subject: own.subject || last.subject, letter, their_name: last.name, their_email: last.email }, { key: last.key, said, ip: `case:${caseRef}`, team, case: caseRef, cid: clean.state.cid, above: words, check, unchecked }, deps).catch(() => ({}));
  }
  let add: string, step: string;
  if (got.sent_to) {
    step = "next:draft";
    add = zh ? `下一封信已经发到 ${got.sent_to}。您回那封邮件一个词 YES，我们就寄给 ${last.to.join("、")}，并抄送您；点头之前什么都不寄。没看到的话，看一下垃圾邮件箱。` : `We emailed this next letter to ${got.sent_to}. Reply to that email with the single word YES and we send it to ${last.to.join(", ")}, with a copy to you. Nothing goes out before that. If you do not see it, check your spam folder.`;
  } else {
    const blank = /still has a blank: (.+)$/.exec(String(got.error ?? ""))?.[1];
    step = blank ? "next:blank" : own ? "next:note" : "next:words";
    add = blank ? (zh ? `这封信还差一处才能替您寄：${blank}。回到写第一封信的那段对话里告诉我们填什么，我们再发给您点头。` : `One thing is missing before we can send this letter for you: ${blank}. Tell us what goes there in the chat where you wrote the first letter, and we email it to you for your YES.`) : own ? notSent(got, zh) : "";
    const doubt = own ? linesInLetter(check, letter) : [];
    const body = [words, doubt.length ? `${zh ? "寄出前请核对这几句，您没跟我们说过：" : "Please check these lines. We did not hear them from you:"}\n${doubt.map((l) => `- ${l}`).join("\n")}` : "", own ? `----- ${zh ? "下一封信" : "the next letter"} -----\n\n${letter}` : "", add, zh ? "事情了结了就回一个词 done。" : "If this is settled, reply with the single word done."].filter(Boolean).join("\n\n");
    if (!words || !(await deps.mail(last.email, { subject: `${last.subject}${zh ? "：下一步" : ": next step"} ${escalationTag(caseRef)}`, body }).catch(() => false))) return { reply: clean, mailed: false };
  }
  if (!add) return { reply: { ...clean, steps: [...clean.steps, step] }, mailed: true };
  const at = clean.state.messages.at(-1), messages = at?.role === "assistant" ? [...clean.state.messages.slice(0, -1), { ...at, content: beforeLetter(String(at.content ?? ""), add) }] : clean.state.messages;
  return { reply: { ...clean, text: beforeLetter(clean.text, add), state: { ...clean.state, messages }, steps: [...clean.steps, step] }, mailed: true };
}

export const liveNext: NextDeps = {
  ...live,
  sent: async (caseRef) => {
    const { withDb } = await import("@/lib/fretgone/violation/store");
    return withDb(async (sql): Promise<Draft | undefined> => {
      const [r] = await sql`select h.detail from fretgone.funnel_event h join fretgone.escalation_case c on c.reference = ${caseRef} and c.stage <> 'closed'
        where h.flow = 'hand_letter' and h.step = 'sent' and strpos(h.detail, ${`"case":${JSON.stringify(caseRef)}`}) > 0 order by h.id desc limit 1`;
      const d = r ? (JSON.parse(String(r.detail)) as Draft) : undefined;
      return d?.case === caseRef ? d : undefined;
    });
  },
};
