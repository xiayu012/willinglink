// 把几只手接到网站 AI 手里（jimmy 2026-12-27：分身各做一只，最后由一处连起来）。
// 第一只 ask_people 早就接在 talk 里；这里接另外三只：寄信、拍照、填表。
// 寄信的特别：它不是 AI 去叫的工具，是卷宗里的一格（case-file.ts 的 send_to）：AI 只写“寄给谁、他是谁”，信用卷宗那一格里的，等出口把关改定以后才真去起草（sendFinal），免得寄出去的是没核过的那一版。
import { isChinese } from "@/workers/gmail/talk-language.mjs";
import type { CourtForm } from "@/lib/fretgone/features/types";
import type { BrainReply } from "../brain";
import { type Box, lettersIn } from "../letter-boxes";
import { isPleading } from "../own-letter";
import { toldBefore } from "../same-tongue";
import { ABOUT, aboutTool, readAbout, THINGS } from "../things";
import { stateName } from "../state-name";
import { mentions, stateNamed } from "../states";
import { type FillArgs, type Facts, changedFacts, factsIn, fillFormTool, run as fillForm, together } from "./fill-form";
import { openClaim, tool as claimTool } from "./open-claim";
import { description as photoWords, name as photoName, parameters as photoArgs, run as photoRecord, courtBook, type Court } from "./photo-record";
import { name as phoneName, phoneHandOn, run as phoneCall, tool as phoneTool } from "./phone-call";
import { run as sendLetter } from "./send-letter";
import { name as meetingName, run as callMeeting, tool as meetingTool } from "./call-board-meeting";

export type Hand = { tool: { type: "function"; function: { name: string; description: string; parameters: unknown } }; use: (args: Record<string, unknown>, said: string) => Promise<Record<string, unknown>> };
/** letter：寄的是哪一封（那次 write_letter 的编号；照表出的是空字）；also：同一回还要寄的别的几封。 */
export type SendAsk = { to: string[]; name: string; email: string; letter?: string; also?: SendAsk[] };
type Who = { key: string; ip: string; team: boolean; /** 卷宗里记着的：这件事走哪种法院证据册。 */ court?: Court; /** 这段对话里以前给每张表的事实（fill-form.ts earlierFacts）。 */ facts?: Record<string, Facts>; /** 以前读过的法条。 */ read?: string; /** 他没说在哪个州时猜的州；用上了就由代码说明是猜的。 */ guess?: () => string | undefined; /** 他在信框里亲手填的：邮箱、改过的句子。和他打的话一样算。 */ typed?: string };

const line = (v: unknown, most: number) => String(v ?? "").replace(/\s+/g, " ").trim().slice(0, most);
const MAIL = /[\w.+%-]+@[\w-]+(?:\.[\w-]+)+/g;
const zhIn = (t: string) => isChinese(t);

const SEND_TOOL = { type: "function" as const, function: { name: "send_letter", description: "Email a letter you wrote for this person, as it stands in its box. If there is more than one, give the subject of the one that goes. Use it only when they want us to send it. Nothing goes out until they say yes.", parameters: { type: "object", properties: { to: { type: "array", items: { type: "string" }, maxItems: 5 }, their_name: { type: "string" }, their_email: { type: "string" }, letter: { type: "string", description: "its subject" } }, required: ["to", "their_name", "their_email"] } } };

/** 只核对地址，不寄：缺什么、哪个地址他没说过，当场退回给 AI。 */
export function sendAsk(args: Record<string, unknown>, said: string, key: string): Record<string, unknown> {
  const to = [...new Set((Array.isArray(args.to) ? args.to : [args.to]).map((x) => line(x, 254).toLowerCase()).filter(Boolean))].slice(0, 5);
  const name = line(args.their_name, 100), email = line(args.their_email, 254).toLowerCase() || (key.startsWith("email:") ? key.slice(6) : "");
  const missing = [!to.length && "to", !name && "their_name", !email && "their_email"].filter(Boolean);
  if (missing.length) return { sent: false, missing };
  const heard = new Set([...(said.match(MAIL) ?? []), ...(key.startsWith("email:") ? [key.slice(6)] : [])].map((x) => x.toLowerCase()));
  const bad = [email, ...to].filter((x) => !heard.has(x));
  if (bad.length) return { sent: false, error: `they never gave this address: ${[...new Set(bad)].slice(0, 3).join(", ")}` };
  return { sent: false, ready: { to, name, email } satisfies SendAsk, goes_out: "after their yes, with the letter you wrote" };
}

/** 这一轮能用的几只手。填好的表：网页在他浏览器里画，邮件渠道由收信程序填成附件（workers/gmail/hand-forms.mjs）。 */
export function hands({ key, ip, team, court, facts = {}, read = "", guess, typed = "" }: Who): Record<string, Hand> {
  const ctx = (said: string) => ({ key, said, ip, team });
  // 它常在一口气里又改一处又补一样：两次一起跑，后写完的拿改之前的那份盖回去，改过的又变回原样
  // （2026-12-29 佐治亚：改对了的第八条被盖掉，AI 只好叫他自己改）。一次一次来。
  let filling: Promise<unknown> = Promise.resolve();
  const inTurn = <T>(work: () => Promise<T>): Promise<T> => { const mine = filling.then(work); filling = mine.catch(() => {}); return mine; };
  return {
    send_letter: { tool: SEND_TOOL, use: async (args, said) => sendAsk(args, `${said}\n${typed}`, key) },
    [ABOUT]: { tool: aboutTool, use: (args) => readAbout(args.which, key, THINGS, facts) },
    [photoName]: { tool: { type: "function", function: { name: photoName, description: photoWords, parameters: photoArgs } }, use: (args, said) => photoRecord(args, { ...ctx(said), court }) },
    [meetingName]: { tool: meetingTool, use: (args, said) => callMeeting(args, ctx(said)) },
    ...(phoneHandOn() ? { [phoneName]: { tool: phoneTool, use: (args: Record<string, unknown>, said: string) => phoneCall(args, ctx(said)) } } : {}),
    fill_form: { tool: fillFormTool, use: (args, said) => inTurn(async () => {
      court = courtBook(args.form, args.facts ?? {}, court);
      const form = String(args.form), maybe = guess?.(), change = args.change as { was: string; now: string } | undefined, fixed = change && changedFacts(facts[form], change.was, change.now), given = fixed ?? factsIn(args as FillArgs), earlier = change ? undefined : facts[form];
      if (change && !fixed) return { error: facts[form] ? "those words are not in the facts on that form" : "that form is not filled yet: use fill_form", ...(facts[form] ? { facts: facts[form] } : {}) };
      // 代码认不准他说的州：先听 AI 从他话里读出来的，它没填才用猜的。是猜的，回话里由代码说明，和查法条一样。
      const state = stateNamed(said).length ? undefined : stateName(given.state) || maybe;
      const out = await fillForm({ form, facts: state ? { ...given, state } : given }, { ...ctx(state ? `${said}\nIn the state of ${state}.` : said), earlier, read: `${read}\n${args.read ?? ""}` });
      facts[form] = fixed ?? together(earlier, given);
      return { ...out, given: facts[form], ...(state && state === maybe && !mentions(said, state) && !out.error ? { guessed: true } : {}) };
    }) },
    open_claim: { tool: claimTool, use: (args, said) => openClaim(args, ctx(said)) },
  };
}

/** 拍照记录开好了：链接在他邮箱里，这句由代码说。 */
export function photoLine(got: Record<string, unknown>[], zh: boolean): string {
  const p = got.find((x) => typeof x.sent_to === "string" && (x.sent === true || x.already_open === true));
  if (!p) return "";
  // 给法院的那两种：照片不回到对话，邻居写的也在他自己的页面上。
  if (p.court_book) return zh ? `给法院用的证据册开好了，链接在 ${p.sent_to} 的邮箱里。用手机打开就能拍，每张自动带日期；在那一页还可以请邻居写下看到了什么，整本打印交上去。这些照片只留在您那一页。` : `Your evidence book for the court is open. The link is in your inbox at ${p.sent_to}. Open it on your phone to take photos; each one is saved with its time. On that page you can also ask neighbors what they saw and print it all for the court. These photos stay on that page.`;
  return zh ? `照片记录开好了，链接在 ${p.sent_to} 的邮箱里。用手机打开就能拍，每张自动带日期，新照片会回到这里。` : `Your photo record is open. The link is in your inbox at ${p.sent_to}. Open it on your phone to take photos; each one is saved with its time and comes back here.`;
}
/** AI 看到的结果里不带整张表的填写内容，只留名字。 */
export function formsOf(out: Record<string, unknown>): { forms: CourtForm[]; told: Record<string, unknown> } {
  const forms = (Array.isArray(out.forms) ? out.forms : []) as CourtForm[];
  return { forms, told: forms.length ? { ...out, forms: forms.map((f) => f.title) } : out };
}

const OPEN = "\u2063\u2063\u2063";
/** 放在信前面；没有信就放最后。 */
export const beforeLetter = (text: string, add: string) => { const at = text.indexOf(OPEN); return at < 0 ? `${text.trimEnd()}\n\n${add}` : `${text.slice(0, at).trimEnd()}\n\n${add}\n\n${text.slice(at)}`; };
const WANT = { en: "We can send this letter for you and watch for the answer.", zh: "这封信我们可以替您寄，并盯着对方回没回。" };

/** 信头自己写着“挂号寄出”的。 */
export const byPost = (body: string) => /^\W*(?:(?:sent|by|via)\s+)*(?:usps\s+)?certified mail\b/im.test(body.slice(0, 400));

/** 落款那一格就是他自己的名字；下面已经写着名字的，空格那一行去掉。 */
export function signedBy(body: string, name: string): string {
  const box = /\[(?:your|my) (?:full )?name[^\]\n]*\]/gi, without = body.replace(/^[ \t]*\[(?:your|my) (?:full )?name[^\]\n]*\][ \t]*\n+/gim, "");
  return (without.slice(-400).toLowerCase().includes(name.toLowerCase()) ? without : body).replace(box, name);
}

/** 去掉 reply.asks 里那几段提议（beyond-letter.ts 挑的；把关可能改过尾巴，只认开头）。 */
function withoutAsks(reply: BrainReply): BrainReply {
  const heads = (reply.asks ?? []).map((x) => x.slice(0, 40)).filter(Boolean);
  if (!heads.length) return reply;
  const cut = (text: string) => { const at = text.indexOf(OPEN), talk = (at < 0 ? text : text.slice(0, at)).split("\n\n").filter((p) => !heads.some((h) => p.startsWith(h))).join("\n\n"); return at < 0 ? talk : `${talk.trimEnd()}\n\n${text.slice(at)}`; };
  const last = reply.state.messages.at(-1), messages = last?.role === "assistant" ? [...reply.state.messages.slice(0, -1), { ...last, content: cut(String(last.content ?? "")) }] : reply.state.messages;
  return { ...reply, text: cut(reply.text), state: { ...reply.state, messages } };
}

/** 没替他寄成，每一种都用一句话告诉他：为什么、接下来怎么办（2026-12-28：以前只记在后台，他一直等一封不会来的确认信）。 */
export function notSent(got: Record<string, unknown>, zh: boolean): string {
  const error = String(got.error ?? ""), missing = Array.isArray(got.missing) ? got.missing.map(String) : [];
  const [en, cn] = missing.includes("letter") ? ["there is no letter to send yet. Tell us what it should say", "现在还没有可以寄的信。告诉我们信里要说什么"]
    : missing.includes("subject") ? ["it has no subject line. Tell us what to put there", "它还没有标题。告诉我们标题写什么"]
    : /too many letters/.test(error) ? ["that is the most we can send in one day. Ask us again tomorrow, or send it yourself", "今天替您寄的已经到上限了。明天再跟我们说一声，或者您自己寄"]
    : /confirmation email to (\S+)/.test(error) ? [`our email to ${/email to (\S+)/.exec(error)![1]} did not go through. Check that address and tell us again`, `发到 ${/email to (\S+)/.exec(error)![1]} 的邮件没有发成。请核对这个邮箱，再告诉我们一次`]
    : /their own address/.test(error) ? ["the address it goes to is your own. Tell us theirs", "收信的邮箱是您自己的。告诉我们对方的邮箱"]
    : /our own address/.test(error) ? ["that address is ours. Tell us the right one", "那个邮箱是我们的。告诉我们正确的邮箱"]
    : /never gave/.test(error) ? ["we need the exact email address from you. Type it here", "我们需要您亲自写一遍准确的邮箱。请打在这里"]
    : /too long/.test(error) ? ["it is too long to email. Ask us to shorten it", "它太长了，寄不了。叫我们改短就行"]
    : /at most five/.test(error) ? ["one letter goes to at most five addresses. Tell us which five", "一封信最多寄给五个邮箱。告诉我们是哪五个"]
    : /form link/.test(error) ? ["it has a link that only works when you send it from your own email. Please send it yourself", "信里有一个链接，要从您自己的邮箱寄才有用。请您自己寄"]
    : /court papers/.test(error) ? ["we do not send court papers. Please file it with the court yourself", "我们不代寄法院文书。请您自己交给法院"]
    : ["something went wrong on our side. Please ask us again in a few minutes", "我们这边出了点问题。请过几分钟再跟我们说一声"];
  return zh ? `这封信没有寄出去：${cn}。` : `We have not sent this letter: ${en}.`;
}

/** 信改定以后：他要寄的，去起草、发确认信；没说要寄的，说一次“我们可以替您寄”。signing：正等着收签名的那封先不寄。 */
export async function sendFinal(reply: BrainReply, { key, ip, team, said, notice, signing, check, removed, unchecked }: { key: string; ip: string; team: boolean; said: string; notice: boolean; signing: boolean; check?: string[]; removed?: string[]; unchecked?: boolean }, send = sendLetter): Promise<BrainReply> {
  const boxes = lettersIn(reply), asks = reply.send ? [reply.send, ...(reply.send.also ?? [])] : [];
  if ((!boxes.length && !asks.length) || !key || !reply.steps.includes("case-file")) return reply;
  const zh = zhIn(said), adds: string[] = [], steps: string[] = [];
  for (const ask of asks) {
    // 说了是哪一封的寄那一封；没说的（老路）是最后一封。
    const own: Box | undefined = ask.letter === undefined || boxes.length === 1 ? boxes.at(-1) : boxes.find((x) => (x.id ?? "") === ask.letter);
    const which = own && boxes.length > 1 ? own.subject : "", letter = own ? signedBy(own.body, ask.name) : "";
    let add = "", step = "";
    const got = !own ? (isPleading(reply.text) ? { error: "we do not send court papers" } : { missing: ["letter"] }) as Record<string, unknown> : await send({ to: ask.to, subject: own.subject, letter, their_name: ask.name, their_email: ask.email }, { key, said, ip, team, cid: reply.state.cid, check, removed, unchecked, who: own.to, letter: own.id, exact: own.edited }).catch(() => ({}) as Record<string, unknown>);
    const blank = /still has a blank: (.+)$/.exec(String(got.error ?? ""))?.[1];
    if (got.sent_to) {
      step = "send:draft";
      add = zh ? `${which ? `“${which}”这封信` : "这封信"}已经发到 ${got.sent_to} 给您过目。您回那封邮件一个词 YES，我们就寄给 ${ask.to.join("、")}，并抄送您；点头之前什么都不寄。对方回信会回到这里。没看到邮件的话，看一下垃圾邮件箱。` : `We emailed ${which ? `the letter “${which}”` : "this letter"} to ${got.sent_to} for you to check. Reply to that email with the single word YES and we send it to ${ask.to.join(", ")}, with a copy to you. Nothing goes out before that, and their answer comes back here. If you do not see it, check your spam folder.`;
    } else if (blank) {
      step = "send:blank";
      add = zh ? `${which ? `“${which}”` : ""}还差一处就能替您寄：${blank}。告诉我们填什么就行。` : `One thing is missing before we can send ${which ? `“${which}”` : "it"} for you: ${blank}. Tell us what goes there.`;
    } else {
      step = `send:no:${String(got.error ?? (got.missing ? `missing ${got.missing}` : "unknown")).slice(0, 60)}`;
      add = notSent(got, zh);
      if (which) add = zh ? add.replace("这封信", `“${which}”`) : add.replace("this letter", `“${which}”`);
    }
    adds.push(add);
    steps.push(step);
  }
  // 开某一样用的信只有他自己寄才算数；写明挂号寄的，我们只会发邮件：都不说我们可以代寄。
  if (!asks.length && !notice && !signing && !(boxes.length && boxes.every((x) => x.starts || byPost(x.body))) && !Object.values(WANT).some((w) => toldBefore(reply.state, w))) {
    adds.push(zh ? `${WANT.zh}要的话说一声，附上收信人的邮箱；您的名字和邮箱还没说过，也一起告诉我们。您点头以后才寄。` : `${WANT.en} If you want that, say so, with the email address it goes to, and your name and email if you have not given them yet. It goes out only after you say yes.`);
  }
  if (!adds.length) return reply;
  const add = adds.join("\n\n");
  // 这一回合说到替他寄信：别的几只手的提议都收起来，他只看到一个下一步。
  reply = withoutAsks(reply);
  const last = reply.state.messages.at(-1), messages = last?.role === "assistant" ? [...reply.state.messages.slice(0, -1), { ...last, content: beforeLetter(String(last.content ?? ""), add) }] : reply.state.messages;
  return { ...reply, text: beforeLetter(reply.text, add), state: { ...reply.state, messages }, steps: [...reply.steps, ...steps] };
}
