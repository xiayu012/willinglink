// 短信走卷宗（case-file.ts），做法同邮件（jimmy 2026-12-27）。开关 FRETGONE_SMS_CASE_FILE=1，默认关；关着时照旧走 sms-ai.ts 的老办法。
// 卷宗按验过签名的手机号存。回话只有一两句；写了整封信的，短信里放不下：请他发邮箱，代码把信寄到那个邮箱。
import { isChinese } from "@/workers/gmail/talk-language.mjs";
import { talk } from "@/lib/fretgone/brain/brain";
import { cameIn, caseTurn, fileFinalLetter, filedLetter, keepInFile, type CaseFile } from "@/lib/fretgone/brain/case-file";
import { gateway } from "@/lib/fretgone/brain/gateway";
import type { Guess } from "@/lib/fretgone/brain/levers/clues";
import { noBlanks } from "@/lib/fretgone/brain/no-blanks";
import { gateReply, hisWords, UNCHECKED } from "@/lib/fretgone/brain/web-path";

export const smsCaseOn = () => process.env.FRETGONE_SMS_CASE_FILE === "1";

/** 整条短信就是在给邮箱（要我们把信寄给他自己）才认。“把它寄给董事会 x@y” 这类不认：寄给别人要他本人点头，走别的路。 */
export function ownAddress(text: string): string | undefined {
  const m = /^\W*(?:(?:(?:yes|ok|sure)[,.! ]+)?(?:(?:my )?e-?mail(?: address)?(?: is)?|(?:e-?mail|send) (?:it |the letter )?(?:to )?me(?: at)?|it'?s|我的邮箱是?|邮箱是?|发到我(?:的)?邮箱|发给我)[\s:：]*)?([\w.+%-]+@[\w-]+(?:\.[\w-]+)+)[\s.。!！]*(?:please|thanks?(?: you)?|谢谢)?[\s.。!！]*$/i.exec(text.trim());
  return m?.[1].toLowerCase();
}

const WANT = { en: "The full letter is written. Text us your email address and we will email it to you.", zh: "整封信写好了。把您的邮箱发过来，我们寄给您。" };
const SEAL = "\u2063\u2063\u2063";

/** 信寄到他给的邮箱。没有写过信的返回空，当普通的话处理。 */
export async function mailFiled(text: string, file: CaseFile | undefined, send: (to: string, m: { subject: string; body: string }) => Promise<string>): Promise<string | undefined> {
  const to = ownAddress(text), letter = filedLetter(file);
  if (!to || !letter) return;
  const subject = /^Subject:[ \t]*(.+)$/im.exec(letter)?.[1].trim() || "Your letter";
  const sent = await send(to, { subject, body: letter.replace(/^Subject:.*\n+/i, "") });
  const zh = isChinese(`${text}\n${file?.entries.join("")}`);
  if (sent === "failed") return zh ? "刚才没寄出去。请核对邮箱再发一次。" : "That did not send. Please check the address and text it again.";
  return zh ? `信已经寄到 ${to}。没看到的话看一下垃圾邮件箱。` : `We emailed the letter to ${to}. If you do not see it, check your spam folder.`;
}

type Options = NonNullable<Parameters<typeof talk>[2]> & { /** 按区号猜的州。 */ guess?: Guess };
/** 一条短信走一个回合。没成返回的 words 是空的，外面退回老办法。 */
export async function smsCaseTurn(said: string, file: CaseFile | undefined, options: Options = {}, call: typeof gateway = gateway): Promise<{ words: string; file?: CaseFile; usd: number }> {
  const before = file ? { messages: cameIn(file), drafts: [], matter: file } : undefined, from = before?.messages.length ?? 0;
  const turned = await caseTurn(talk, before, said, said, { ...options, channel: "sms" }, call);
  if (!turned.reply) return { words: "", file: turned.kept, usd: turned.usd };
  let reply = turned.reply, unchecked = false;
  ({ reply, unchecked } = await gateReply(reply, from));
  if (!unchecked) {
    const text = reply.text, next = await noBlanks(reply, from, hisWords(reply.state));
    if (next.text === text) reply = next;
    else ({ reply, unchecked } = await gateReply(next, from));
  }
  if (turned.kept) reply = keepInFile(reply, turned.kept);
  reply = fileFinalLetter(reply);
  const at = reply.text.indexOf(SEAL);
  // “下面这封信没核对过”是给看得到信的人的：短信里没有信。没核对过的信也不提寄它。
  let words = (at < 0 ? reply.text : reply.text.slice(0, at)).replace(UNCHECKED.en, "").replace(UNCHECKED.zh, "").trim();
  if (at >= 0 && !unchecked) words = `${words}\n${isChinese(words) ? WANT.zh : WANT.en}`;
  // 没核对过的信不留在卷宗里，免得之后一发邮箱就寄了出去。
  const m = reply.state.matter, kept = unchecked && m && filedLetter(m) ? { ...m, entries: m.entries.slice(0, -1) } : m;
  return { words, file: kept, usd: reply.usd };
}
