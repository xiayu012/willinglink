import "server-only";

import { photoWords, RECORD_ABOUT } from "@/lib/fretgone/brain/due-step";
import { guardReply } from "@/workers/gmail/brain.mjs";
import { signWho } from "@/workers/gmail/who.mjs";
import { type Case, mail, withDb } from "./store";

// 从邮件开的照片记录（jimmy 2026-12-27：新照片也要回到那件事）：没有浏览器可回，那件事在邮件卷宗里（due-step.ts mailFile，按寄件人加往来）。
// 做法是走收信那一条路：标题放原来那条往来，正文是照片通知，网站接着那份卷宗做、存回去；回话寄给开记录的人，标题带 Re:，他回信还是这件事。

// 不借收信程序的 askTheBrain：email-ai.mjs 带着收信程序那一整套（画 PDF 的库在网站里打不了包，2026-12-27 把线上构建弄坏过）。
/** 叫网站走一轮邮件那条路，回它说的话和它起的信；没答上来回 null。 */
export async function askSite({ text, who, request = fetch }: { text: string; who: string; request?: typeof fetch }) {
  try {
    const res = await request("https://fretgone.com/api/open/brain", {
      method: "POST", headers: { "content-type": "application/json" },
      body: JSON.stringify({ text, background: "", channel: "email", who, whoSig: signWho(who), reply: true }), signal: AbortSignal.timeout(290_000),
    });
    if (!res.ok) throw new Error(`site ${res.status}`);
    const done = (await res.text()).trim().split("\n").map((l) => JSON.parse(l)).find((x) => x.t === "done");
    if (!done) throw new Error("no answer");
    const own = done.own?.body ? [`----- Letter -----\nSubject: ${done.own.subject}\n\n${done.own.body}`] : [];
    return { reply: String(done.text || "").trim(), letters: own };
  } catch (e) {
    console.warn("photo mail: site did not answer", e instanceof Error ? e.message.slice(0, 160) : "unknown");
    return null;
  }
}

export type MailDeps = {
  /** 开记录的人和那一轮存下卷宗的往来；不是邮件开的回 undefined。 */
  find: (ref: string, personId: string) => Promise<{ email: string; thread: string } | undefined>;
  ask: typeof askSite;
  send: (to: string, m: { subject: string; body: string }) => Promise<unknown>;
};

/** 回话寄出去了回 true。 */
export async function photoMail(c: Case, personId: string, lines: string, deps: MailDeps) {
  const at = await deps.find(c.ref, personId);
  if (!at) return false;
  const text = `${at.thread}\n\n${photoWords(`${RECORD_ABOUT} ${c.data.observed}`, lines)}`;
  // 上传照片那个请求最长 300 秒：只叫一次，不重试。
  const got = await deps.ask({ text, who: at.email });
  if (!got) return false;
  const said = guardReply(got.reply, { said: text, history: "", outsider: false }) || (got.letters.length ? "Your letter is below." : "");
  if (!said) return false;
  await deps.send(at.email, { subject: `Re: ${at.thread.charAt(0).toUpperCase()}${at.thread.slice(1)}`, body: [`${said}\n\nFretGone AI assistant`, ...got.letters].join("\n\n") });
  return true;
}

export const mailDeps: MailDeps = {
  // 卷宗是开记录那一轮末尾存的：记录建好以后 15 分钟内，这个人名下头一份。
  find: (ref, personId) => withDb(async (sql) => {
    const [r] = await sql<{ email: string; step: string }[]>`select p.email, f.step from fretgone.violation_person p
      join fretgone.violation_case c on c.ref = p.ref
      join fretgone.funnel_event f on f.flow = 'case_file' and starts_with(f.step, 'email:' || p.email || ' ')
        and f.created_at between c.created_at and c.created_at + interval '15 minutes'
      where p.id = ${personId} and c.ref = ${ref} and p.role = 'owner' order by f.id limit 1`;
    const thread = r?.step.slice(`email:${r.email} `.length).trim();
    return thread ? { email: r.email, thread } : undefined;
  }),
  ask: askSite,
  send: mail,
};
