// 写信：来龙去脉（对着 app/guide-letters.tsx、app/webmail-links.tsx、workers/gmail/escalation.mjs 写的，那边改了这里一起改）。
import postgres from "postgres";
import type { Thing } from "./index";

export const letters: Thing = {
  id: "letter",
  hand: "write_letter",
  told: "after",
  line: "For someone who needs a thing in writing, to the board, the manager or anyone else: we write it from what they told us and what the law says, and it is ready to go from their own mailbox or by certified mail.",
  page: [
    "First: nothing is needed from them, no name and no email. What we do not know stays in [brackets], and each one becomes a field to fill in on our page.",
    "They get it in a box below our reply. They can change any word there. They type who it goes to, and one tap opens it in their own mailbox, filled in; it goes out when they press send there. Nothing goes out by itself.",
    "By certified mail instead: one tap prints it, they sign it by hand and take it to the post office. It costs them about $10 and proves the day it arrived.",
    "If they ask us to, we send it for them: that takes the address it goes to and their own name and email, and we email it to them first; it goes after they answer YES.",
    "A letter to the board or manager copies contact@fretgone.com unless they take that out. With the copy, if nobody answers by the date in the letter, or in 14 days, we email them a second letter. Without it we do not know it was sent.",
    "We do not send court papers.",
  ],
  now: (key) => status(key),
};

type Row = { subject: string; stage: string; follow_due: string };
export const said = (rows: Row[], tapped: number) => (rows.length
  ? rows.map((r) => `"${r.subject}": ${r.stage === "closed" ? "closed" : r.stage === "reminded" ? "no answer yet, and we sent them the second letter" : `sent; we look for an answer until ${r.follow_due}`}`).join("; ")
  : tapped ? "they opened a letter in their mailbox; we have not received a copy, so it may not have been sent" : "");

async function status(key: string): Promise<string> {
  const [, where, who] = /^(web|email):(.+)$/.exec(key) ?? [], url = process.env.POSTGRES_URL?.trim();
  if (!who || !url) return "";
  const sql = postgres(url, { max: 1, idle_timeout: 5 });
  try {
    const taps = where === "web" ? (await sql<{ ref: string }[]>`select ref from fretgone.funnel_event where flow = 'letter_ref' and step = 'tap' and vid = ${who} and ref is not null order by id desc limit 10`).map((r) => r.ref) : [];
    const rows = await sql<Row[]>`select subject, stage, follow_due::text from fretgone.escalation_case where ${where === "web" ? sql`reference = any(${taps})` : sql`lower(owner_email) = ${who.toLowerCase()}`} order by created_at desc limit 3`;
    return said(rows, taps.length);
  } finally { await sql.end().catch(() => {}); }
}
