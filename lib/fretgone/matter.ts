import "server-only";

import postgres from "postgres";
import { timelineText } from "@/workers/gmail/matter-link.mjs";

// 事项页要显示的东西（2026-12-17）：一件事 = 一个编号 + 它邮件线上的所有人和所有来信。只读，来源是邮件线上已经抄送给我们的信。
export type MatterItem = { when: string; who: string; text: string; via?: "email" | "page" };
export type Matter = {
  ref: string;
  kind: "escalation" | "group";
  subject: string;
  stage: string;
  organizer: string;
  participants: string[];
  timeline: MatterItem[];
  tag: string;
};

const MAILBOX = (process.env.GOOGLE_GMAIL_WATCHED_ADDRESS || "contact@fretgone.com").toLowerCase();
const EMAIL = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g;
const addr = (x: string) => (String(x).match(EMAIL)?.[0] || "").toLowerCase();

export async function loadMatter(ref: string): Promise<Matter | null> {
  if (!/^[a-z0-9]{6,12}$/.test(ref)) return null;
  const url = process.env.POSTGRES_URL?.trim();
  if (!url) return null;
  const sql = postgres(url, { max: 1, idle_timeout: 5 });
  try {
    const [es] = await sql`select owner_email, recipients, subject, stage from fretgone.escalation_case where reference=${ref}`;
    const [ga] = es ? [] : await sql`select organizer_email, invited, subject, stage from fretgone.group_case where reference=${ref}`;
    if (!es && !ga) return null;
    const kind = es ? "escalation" : "group";
    const tag = es ? `[FG-ES-${ref}]` : `[FG-GA-${ref}]`;
    const organizer = String(es ? es.owner_email : ga.organizer_email);
    const known: string[] = (es ? es.recipients : ga.invited) || [];
    const mails = await sql`select sender, recipients, received_at, body from fretgone.gmail_inbound_email where subject ilike ${`%${tag}%`} order by received_at asc nulls last limit 200`;
    const comments = await sql`select author_name, body, created_at from fretgone.matter_comment where reference=${ref} order by created_at asc limit 200`.catch(() => []);
    const people = new Set<string>([organizer.toLowerCase(), ...known.map((x) => x.toLowerCase())]);
    const timeline: MatterItem[] = [];
    for (const m of mails) {
      const who = addr(m.sender);
      if (who && who !== MAILBOX) people.add(who);
      for (const r of m.recipients || []) { const a = addr(r); if (a && a !== MAILBOX) people.add(a); }
      const text = timelineText(m.body);
      if (text) timeline.push({ when: new Date(m.received_at ?? Date.now()).toISOString(), who: who || "unknown", text, via: "email" });
    }
    for (const c of comments) timeline.push({ when: new Date(c.created_at).toISOString(), who: c.author_name || "A participant", text: String(c.body), via: "page" });
    timeline.sort((a, b) => a.when.localeCompare(b.when));
    return { ref, kind, subject: String(es ? es.subject : ga.subject), stage: String(es ? es.stage : ga.stage), organizer, participants: [...people].filter(Boolean).slice(0, 40), timeline, tag };
  } catch {
    return null;
  } finally {
    await sql.end().catch(() => {});
  }
}
