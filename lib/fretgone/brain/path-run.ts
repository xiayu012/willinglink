// 网站这一侧记“走通的一串”（workers/gmail/path-run.mjs）：这一轮发生了什么，只挑事实，不记正文。
import postgres from "postgres";
import { pathSteps } from "@/workers/gmail/path-run.mjs";
import { fillCard } from "@/lib/fretgone/card/fill";
import { ownLetter } from "./own-letter";
import { DUE_NOTICE } from "./due-step";
import { recordPaid } from "./spend";

type Turn = { channel: string; said: boolean; due?: { case: string }; text: string; steps: string[]; tools?: string[] };
type Step = { t: string; [k: string]: unknown };

const salutation = (body: string) => (body.split("\n").find((l) => /^\s*(?:Dear|Hello|Hi|To)\b/.test(l)) ?? body.split("\n")[0] ?? "").trim().slice(0, 80);

/** said：这一轮是他本人说的话（不是系统通知）。due：这一轮是到期那一步。 */
export function turnSteps({ channel, said, due, text, steps, tools = [] }: Turn): Step[] {
  const own = ownLetter(text);
  if (due) {
    // 条号从它说出的话里取（steps 和 timing.tools 里只有查了什么，没有条号）。
    const sections = [...new Set((text.match(/§+\s?\d[\w.\-:()]*/g) ?? []).map((x) => x.replace(/[.\-:]+$/, "")))];
    return [{ t: "due_step", case: due.case, new_letter: Boolean(own), ...(own ? { subject: own.subject, to: salutation(own.body), length: own.body.length } : {}), looked_up: tools.map((x) => x.split(" ")[0]).filter((x) => /^read_|^state_office|^search/.test(x)), sections }];
  }
  return [
    ...(said ? [{ t: "user_said", channel }] : []),
    ...(own ? [{ t: "own_letter", subject: own.subject, to: salutation(own.body), length: own.body.length }] : []),
    ...steps.filter((x) => x.startsWith("draft_letter:")).map((x) => ({ t: "feature_letter", feature: x.slice("draft_letter:".length) })),
  ];
}

/** 他本人说过的最近几句：系统通知不算，邮件里我们垫在前面的背景去掉。 */
export function theirLines(messages: { role: string; content?: unknown }[]): string[] {
  return messages.filter((m) => m.role === "user").map((m) => String(m.content ?? "").split("\nWhat they just wrote:\n").at(-1)!)
    .filter((t) => t.trim() && !t.startsWith("[Notice from our system") && !t.startsWith(DUE_NOTICE)).slice(-6);
}

/** 这段对话第一次出现信时补填一次处境：现成的卡（lib/fretgone/card/fill.ts），一行只填一次，填不出来也不再试。回花了多少美元。 */
export async function fillSituation(sql: postgres.Sql, { conversation, cid }: { conversation: string; cid: string }, said: string[], fill = fillCard): Promise<number> {
  const [mine] = await sql`update fretgone.path_run set situation = '{"cards":null}'::jsonb where conversation = ${conversation} and cid = ${cid} and situation is null returning id`;
  if (!mine) return 0;
  const card = await fill(said);
  if (card.cards) await sql`update fretgone.path_run set situation = ${JSON.stringify({ cards: card.cards })}::text::jsonb where id = ${mine.id}`;
  return card.usd;
}

export async function notePath(target: { conversation: string; cid?: string; open?: boolean; ref?: string }, steps: Step[], messages?: { role: string; content?: unknown }[], fill?: typeof fillCard) {
  const url = process.env.POSTGRES_URL?.trim();
  if (!url) return;
  const sql = postgres(url, { max: 1, idle_timeout: 5 });
  try {
    await pathSteps(sql, target, steps);
    if (messages && target.open && steps.some((s) => s.t === "own_letter" || s.t === "feature_letter")) await recordPaid("path_card", await fillSituation(sql, { conversation: target.conversation, cid: target.cid ?? "" }, theirLines(messages), fill));
  } catch (e) {
    console.warn("path situation failed", e instanceof Error ? e.message.slice(0, 160) : "unknown");
  } finally {
    await sql.end().catch(() => {});
  }
}
