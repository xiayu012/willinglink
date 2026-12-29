// 紧急维修：来龙去脉（对着 workers/gmail/emergency-repair.mjs 和 app/emergency-plan-preview.tsx 写的，那边改了这里一起改）。
// 原来是 hands/board-letter.ts：AI 要先叫它才知道是怎么回事，拿主意那一步只看得到头一句，说话那一步一句都看不到。
import postgres from "postgres";
import type { Thing } from "./index";

export const emergencyRepairs: Thing = {
  id: "emergency_repairs",
  line: "For an association where nobody wants to be on call for emergencies: an owner reports a leak or an outage, and our AI sends the association's own repair company right away.",
  page: [
    "It is for the common areas, and it belongs to the board: when it sends for a repair, it is the association asking. For fire, a gas smell or an injury, people call 911.",
    "First: the board has to want it. One director's approval turns it on.",
    "It starts with one letter to the directors, written with write_letter with starts set to emergency_repairs. Where that letter says [board link], the directors get the link to approve it. This person sends it from their own mailbox: that is what starts it, so we cannot send this one for them.",
    "Next: a director opens the link, approves, and fills in there the repair companies with their phone numbers and the owners who may report. Once that is in, it is on, and we email the directors a notice for all owners.",
    "Then: an owner calls, texts or emails us, and our AI emails the right repair company, and phones it too if the company has agreed to our calls. No officer has to be reachable.",
    "The most one repair may cost is the amount the letter names, if it names one; a director can change it later by email, replying LIMIT and the amount. It is not on the page behind the link. We do not pay the repair company: the association pays it the way it does now.",
  ],
  now: (key) => status(key),
  // 标题的样子是收信程序认的（workers/gmail/emergency-repair.mjs isPlanOpening）；抄送我们，才立得起来。
  letter: {
    here: "[board link]",
    link: (ref) => `https://fretgone.com/board/plan/${ref}`,
    sendAs: (ref) => ({ before: "Emergency repair plan — ", after: ` [FG-EP-${ref}]`, cc: "contact@fretgone.com", flow: "emergency_plan", ref }),
  },
};

type Row = { status: string; directors: number; approved: number; vendors: number; owners: number };
/** 数据库里那几格说成一句。 */
export function said(row: Row | undefined, tapped: boolean): string {
  if (!row) return tapped ? "this person opened the letter to the board in their mailbox; we have not received a copy, so it may not have been sent" : "";
  if (row.status === "active") return "it is on";
  if (row.status === "incomplete") return "we got the letter, but it was not addressed to any director";
  const lacks = [!row.approved && "a director's approval", !row.vendors && "a repair company", !row.owners && "the list of owners"].filter(Boolean);
  return `the letter went to ${row.directors} director${row.directors === 1 ? "" : "s"}; still to come: ${lacks.join(", ") || "nothing, it is being turned on"}`;
}

/** 只认他自己的：网页上是他这个浏览器点开过的那一封，邮件里是从他这个邮箱发起的。 */
async function status(key: string): Promise<string> {
  const [, where, who] = /^(web|email):(.+)$/.exec(key) ?? [], url = process.env.POSTGRES_URL?.trim();
  if (!who || !url) return "";
  const sql = postgres(url, { max: 1, idle_timeout: 5 });
  try {
    const refs = where === "web"
      ? (await sql<{ ref: string }[]>`select ref from fretgone.funnel_event where flow = 'emergency_plan' and step = 'draft_click' and vid = ${who} and ref is not null order by id desc limit 5`).map((r) => r.ref)
      : (await sql<{ ref: string }[]>`select reference as ref from fretgone.emergency_plan where lower(organizer_email) = ${who.toLowerCase()} order by created_at desc limit 5`).map((r) => r.ref);
    if (!refs.length) return "";
    const [row] = await sql<Row[]>`select p.status, cardinality(p.vendors) as vendors,
        (select count(*)::int from fretgone.emergency_plan_director d where d.reference = p.reference) as directors,
        (select count(*)::int from fretgone.emergency_plan_director d where d.reference = p.reference and d.vote = 'approve') as approved,
        (select count(*)::int from fretgone.emergency_owner o where o.reference = p.reference) as owners
      from fretgone.emergency_plan p where p.reference = any(${refs}) order by p.created_at desc limit 1`;
    return said(row, true);
  } finally { await sql.end().catch(() => {}); }
}
