// 网站这一侧记“走通的一串”（workers/gmail/path-run.mjs）：这一轮发生了什么，只挑事实，不记正文。
import postgres from "postgres";
import { pathSteps } from "@/workers/gmail/path-run.mjs";
import { ownLetter } from "./own-letter";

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

export async function notePath(target: { conversation: string; cid?: string; open?: boolean; ref?: string }, steps: Step[]) {
  const url = process.env.POSTGRES_URL?.trim();
  if (!url) return;
  const sql = postgres(url, { max: 1, idle_timeout: 5 });
  try {
    await pathSteps(sql, target, steps);
  } finally {
    await sql.end().catch(() => {});
  }
}
