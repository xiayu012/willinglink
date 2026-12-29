// 拍照存证：来龙去脉（对着 hands/photo-record.ts、lib/fretgone/violation/ 的 evidence.ts、photos.ts、photo-step.ts、photo-mail.ts 和
// app/violation/[key]/ 写的，那边改了这里一起改）。一只手两样东西：自己留的照片记录，和填了保护令、紧急叫停表之后给法院的证据册。
import postgres from "postgres";
import type { Thing } from "./index";

export const photoRecord: Thing = {
  id: "photo_record",
  hand: "photo_record",
  line: "For someone who has to show what keeps happening or how something looks: a private link emailed to them, where photos from their phone are saved with the time; after a protection order or urgent stop form, an evidence book for the court.",
  page: [
    "First: one line on what it is about, the state, their name and their own email address, one they typed themselves or wrote to us from. Without the address nothing is opened. The association and the rule they were told can go in too.",
    "Starting it emails a private link to this person only. Nobody else is contacted, and the link is not shown in the chat. The same matter from the same address is not opened twice within 30 days.",
    "Next: they open the link on their phone and it opens the camera. One press takes a photo and saves it, with the time it reached us and a fingerprint of the file. The copy we keep is made smaller, so the original on their phone is worth keeping. Up to 30 photos a day. They take the photos themselves; opening this sets no reminder.",
    "On their page they can write where and when each photo was and what it shows, and print everything, numbered. We do not attach photos to letters we send, or send them to the association.",
    "There are two kinds, and which one opens follows from the court form filled in this conversation, not from anything in the call. A protection order form or an urgent stop form opens the evidence book for the court. With neither, it is their own record.",
    "Their own record: only they have the link, no neighbor is asked, and they can save a photo to attach to their own letter. New photos come back to us: from a web chat, our AI looks at the latest ones and takes a step in that same chat, and emails them what it says; from email, it answers by email. Photos taken within half an hour of each other count once.",
    "The court evidence book: its photos are not sent to our AI and do not come back to the chat. From their page they can ask up to 30 neighbors, 10 at a time. Each neighbor gets this person's name and the about line, can send photos and write what they saw, and that goes into the book under the neighbor's name, with a signature line when printed. Nothing is signed or filed by us.",
    "In a protection order book the other person's name may not be in the about line, and neighbors see a photo of this person's only if they choose to show it.",
  ],
  now: (key) => status(key),
};

type Row = { kind: string; about: string; closed: boolean; opened: Date; photos: number; latest: Date | null; asked: number; answered: number };
const day = (d: Date) => new Date(d).toLocaleDateString("en-US", { dateStyle: "medium", timeZone: "America/Los_Angeles" });
const KINDS: Record<string, string> = { record: "their own photo record", harassment: "a court evidence book for a protection order", "": "a court evidence book to stop work" };
const many = (n: number, one: string) => `${n} ${one}${n === 1 ? "" : "s"}`;

/** 数据库里查到的几本说成几句。网页上只认得出自己记的那种（证据册开的时候没记浏览器号）。 */
export function said(rows: Row[], web: boolean): string {
  if (!rows.length) return web ? "no photo record of their own was opened from this browser; a court evidence book is not tied to a browser, so whether one is open cannot be seen from here" : "";
  return rows.map((r) => [
    `${KINDS[r.kind] ?? "a photo record"} about "${r.about.replace(/\s+/g, " ").slice(0, 120)}", opened ${day(r.opened)}`,
    r.photos && r.latest ? `${many(r.photos, "photo")} from them, the latest on ${day(r.latest)}` : "the link was emailed and no photo from them has come in",
    r.asked ? `${many(r.asked, "neighbor")} asked, ${r.answered} answered` : "",
    r.closed ? "they closed it" : "",
  ].filter(Boolean).join("; ")).join(". ");
}

/** 只认他自己的：网页上是这个浏览器开的记录，邮件里是开给他这个邮箱的。 */
async function status(key: string): Promise<string> {
  const [, where, who] = /^(web|email):(.+)$/.exec(key) ?? [], url = process.env.POSTGRES_URL?.trim();
  if (!who || !url) return "";
  const sql = postgres(url, { max: 1, idle_timeout: 5 });
  try {
    const mine = where === "web" ? sql`c.data->>'vid' = ${who}` : sql`lower(o.email) = ${who.toLowerCase()}`;
    const rows = await sql<Row[]>`select coalesce(c.data->>'evidenceFor', '') as kind, coalesce(c.data->>'observed', '') as about, c.stage = 'closed' as closed, o.created_at as opened,
        (select count(*)::int from fretgone.violation_photo f where f.ref = c.ref and f.person_id = o.id) as photos,
        (select max(f.at) from fretgone.violation_photo f where f.ref = c.ref and f.person_id = o.id) as latest,
        (select count(*)::int from fretgone.violation_person n where n.ref = c.ref and n.role = 'neighbor' and n.active) as asked,
        (select count(*)::int from fretgone.violation_person n where n.ref = c.ref and n.role = 'neighbor' and n.active
          and (exists (select 1 from fretgone.violation_event e where e.ref = c.ref and e.person_id = n.id and e.kind = 'saw')
            or exists (select 1 from fretgone.violation_photo f where f.ref = c.ref and f.person_id = n.id))) as answered
      from fretgone.violation_case c join fretgone.violation_person o on o.ref = c.ref and o.role = 'owner' and o.active
      where c.data->>'evidence' = 'true' and ${mine} order by o.created_at desc limit 3`;
    return said(rows, where === "web");
  } finally { await sql.end().catch(() => {}); }
}
