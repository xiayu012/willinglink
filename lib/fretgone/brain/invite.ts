import "server-only";

import { mail, withDb } from "@/lib/fretgone/violation/store";
import { approveInvites, askInvite, inviteMail, saysYes, sentLine, undoInvite } from "@/workers/gmail/invite.mjs";
import type { BrainState } from "./brain";

// 把人请进来的网站这一头（规矩在 workers/gmail/invite.mjs）。
/** 给 AI 的那个轮子：只记成等他点头，要给他看的话放进 lines，由 route 写在回话最后。 */
export const inviteOn = (key: string, lines: string[]) => (ask: Record<string, unknown>, said: string) =>
  withDb(async (sql) => {
    const got = (await askInvite(sql, key, ask, said)) as Record<string, unknown>;
    if (typeof got.shown_to_them === "string" && !lines.includes(got.shown_to_them)) lines.push(got.shown_to_them);
    return got;
  });

/** 他单独回了一句同意、而且上一句我们正问着：发出去，回要对他说的话和接上这两句的对话。别的情况是 undefined，照常问 AI。 */
export async function sendInvited(key: string, words: string, state: BrainState): Promise<{ text: string; state: BrainState } | undefined> {
  const last = state.messages.at(-1);
  if (!saysYes(words) || last?.role !== "assistant") return undefined;
  const chinese = /[\u4e00-\u9fff]/.test(`${words}${state.messages.filter((m) => m.role === "user").at(-1)?.content ?? ""}`);
  return withDb(async (sql) => {
    const people = await approveInvites(sql, key, String(last.content ?? ""));
    if (!people.length) return undefined;
    const sent: string[] = [];
    // 发不出去的放回去等他再点一次，不说成已经发了。
    for (const p of people) if ((await mail(p.email, inviteMail(p))) === "failed") await undoInvite(sql, p.row); else sent.push(p.name);
    const text = sent.length ? sentLine(sent, chinese) : chinese ? "刚才没发出去，请再回一个“好”，我重发。" : "That did not go out just now. Reply YES again and we resend it.";
    return { text, state: { ...state, messages: [...state.messages, { role: "user" as const, content: words }, { role: "assistant" as const, content: text }] } };
  }).catch((e) => { console.warn("invite not sent", e instanceof Error ? e.message.slice(0, 120) : "unknown"); return undefined; });
}
