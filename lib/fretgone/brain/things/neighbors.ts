// 拉邻居一起：问邻居（ask_people）、业主表决（hold_owner_vote）、董事会开会（call_board_meeting）、请一个人进来（invite_person）。
// 对着 ask-homes.ts、lib/fretgone/owner-survey/actions.ts、workers/gmail/owner-survey.mjs、owner-vote.ts、lib/fretgone/assessment/actions.ts、
// hands/call-board-meeting.ts、lib/fretgone/board-meeting/、workers/gmail/invite.mjs 写的，那边改了这里一起改。
import postgres from "postgres";
import type { Thing } from "./index";

export const askPeople: Thing = {
  id: "ask_people",
  hand: "ask_people",
  line: "For someone who needs neighbors with them or wants to hear from them (petition, witness accounts, poll, note to every home): they list only their own home and pass a link on.",
  page: [
    "To start: what is asked or said, the association's name, their own unit or address, name and email. No list of neighbors is needed. Asking a few named people needs their names and emails; asking for the board needs two homes or more.",
    "Only they get an email at first. Nobody else is contacted until they reply YES to it.",
    "After YES we email them a link and a short note to copy to neighbors (email, owners' group, paper at the door); each neighbor adds their own home and email there and gets their own page. Halfway we send them the note again. For a note with nothing to answer there is no joining link: they print or forward it.",
    "A signature: each person types their own full name; nobody can sign for someone else. Witness statements: each writes on their own page, then prints and signs it.",
    "We remind the homes on the page that have not answered, count one answer per home, and send this person the result, with a printable copy of the signatures or statements. It comes back into this chat too.",
    "It is not a vote and changes nothing by itself. Owners who want the board to hold a meeting or a vote gather signatures this way and hand them in.",
    "It closes two weeks from today unless they name a day.",
  ],
  now: (key) => surveyStatus(key),
};

export const ownerVoteThing: Thing = {
  id: "hold_owner_vote",
  hand: "hold_owner_vote",
  line: "For a director who needs the owners to vote (dues, a charge, a document change, removing or electing directors): we notify and count.",
  page: [
    "Only a director starts it. Owners who are not directors first collect signatures (ask_people) and hand them to the board. A Florida HOA recalls directors by written signatures, not at a meeting.",
    "To start: the association and state, their name and email, every home's unit with names and emails where they have them, the meeting date, time and time zone, and the matter itself (the amounts and budget, the exact wording, the director or the candidates). Homes without an email get a printed notice the board delivers.",
    "Only they get an email at first: it opens the notice to read, change and approve. No owner is contacted before that.",
    "Then we send the notice to each home and count one vote per home; online clicks count only where their documents or state law allow it.",
    "It does not decide the matter for them and we do not know their documents unless they tell us the numbers.",
  ],
  now: (key) => voteStatus(key),
};

export const boardMeetingThing: Thing = {
  id: "call_board_meeting",
  hand: "call_board_meeting",
  line: "For a board changing who signs on or views the association's bank account: a short online meeting and the bank papers.",
  page: [
    "Only for bank account access, nothing else on the agenda.",
    "To start: their email and the other directors' emails; a time is optional, 4 to 60 days out.",
    "Only they get an email at first; no director is contacted until they confirm there. Then each director gets the notice and link, our AI runs the vote at the meeting, and the papers for the bank are made after the secretary signs.",
  ],
  now: (key) => meetingStatus(key),
};

export const inviteThing: Thing = {
  id: "invite_person",
  hand: "invite_person",
  line: "Once their letter has gone out from their own mailbox: bring one named person into that matter.",
  page: [
    "First: a letter on this matter has already gone out from their own email; before that there is nothing to show. It works from the website chat.",
    "To start: the person's name and email (typed by them), what they are asked to do, and their own name.",
    "They answer YES in this chat, then we write to that person and copy them. That person sees the emails on the matter, not this chat; their reply reaches this person, not the board.",
  ],
  now: (key) => inviteStatus(key),
};

const DAY = (d: Date | string) => new Date(d).toISOString().slice(0, 10);
type Sql = ReturnType<typeof postgres>;
/** 只认他自己的：邮件里按他的邮箱；网页上按这个浏览器号。没有库时回空。 */
async function mine(key: string, look: (sql: Sql, where: "web" | "email", who: string) => Promise<string>): Promise<string> {
  const [, where, who] = /^(web|email):(.+)$/.exec(key) ?? [], url = process.env.POSTGRES_URL?.trim();
  if (!who || !url) return "";
  const sql = postgres(url, { max: 1, idle_timeout: 5 });
  try {
    return await look(sql, where as "web" | "email", where === "email" ? who.toLowerCase() : who);
  } finally { await sql.end().catch(() => {}); }
}

export type Survey = { question: string; stage: string; close_at: Date | string; how: string | null; homes: number; answered: number; yes: number; enough: number | null };
export function surveySaid(rows: Survey[]): string {
  return rows.map((r) => {
    const count = r.how === "sign" ? `${r.yes} of ${r.homes} home${r.homes === 1 ? "" : "s"} on the page signed${r.enough ? ` (${r.enough} set as enough)` : ""}` : r.how === "read" ? `${r.answered} of ${r.homes} home${r.homes === 1 ? "" : "s"} opened it` : `${r.answered} of ${r.homes} home${r.homes === 1 ? "" : "s"} on the page answered`;
    const state = r.stage === "draft" ? "drafted; waiting for their YES, nobody else contacted" : r.stage === "open" ? `out until ${DAY(r.close_at)}, ${count}` : r.stage === "closed" ? `closed, ${count}` : "withdrawn";
    return `"${r.question}": ${state}`;
  }).join("; ");
}
/** 网页上发起时记过浏览器号（actions.ts noteSurveyTap）；邮件里按发起人邮箱。 */
const surveyStatus = (key: string) => mine(key, async (sql, where, who) => {
  const refs = where === "web"
    ? sql`select ref from fretgone.funnel_event where flow = 'survey_ref' and step = 'tap' and vid = ${who}`
    : sql`select ref from fretgone.owner_survey_person where starter and lower(email) = ${who}`;
  const rows = await sql<Survey[]>`select s.question, s.stage, s.close_at, d.data->>'how' as how, (d.data->>'enough')::int as enough,
      (select count(distinct p.home)::int from fretgone.owner_survey_person p where p.ref = s.ref and p.role = 'owner' and p.active) as homes,
      (select count(*)::int from fretgone.owner_survey_answer a where a.ref = s.ref) as answered,
      (select count(*)::int from fretgone.owner_survey_answer a where a.ref = s.ref and a.choice = 1) as yes
    from fretgone.owner_survey s left join fretgone.owner_dues d on d.ref = s.ref where s.ref in (${refs}) order by s.created_at desc limit 3`;
  return surveySaid(rows);
});

/**
 * 表决和董事会没记浏览器号。跟索赔案卷同一个办法：网页上只认这个浏览器某一轮记录（plate）里有那个邮箱、
 * 且那件事是在那一轮回话前几分钟里开的；邮件里按发起邮箱。
 */
export type Vote = { stage: string; meeting: string | null; homes: number; voted: number };
export const voteSaid = (v: Vote | undefined) => (!v ? "" : v.stage === "draft" ? "drafted; waiting for a director to approve the notice, no owner contacted" : v.stage === "voting" ? `notice out${v.meeting ? `, meeting ${v.meeting.slice(0, 10)}` : ""}; ${v.voted} of ${v.homes} homes have voted` : `the vote is ${v.stage}; ${v.voted} of ${v.homes} homes voted`);
const voteStatus = (key: string) => mine(key, async (sql, where, who) => {
  const found = where === "email"
    ? sql`select s.ref from fretgone.special_assessment s join fretgone.special_assessment_person p on p.ref = s.ref where p.role = 'board' and lower(p.email) = ${who} order by s.created_at desc limit 1`
    : sql`select s.ref from fretgone.funnel_event e join fretgone.special_assessment s on s.created_at between e.created_at - interval '6 minutes' and e.created_at
        join fretgone.special_assessment_person p on p.ref = s.ref and p.role = 'board' and position(lower(p.email) in lower(e.detail)) > 0
        where e.flow = 'plate' and e.step = ${`web:${who}`} order by s.created_at desc limit 1`;
  const [row] = await sql<Vote[]>`select s.stage, s.data->'meeting'->>'at' as meeting,
      (select count(distinct p.home)::int from fretgone.special_assessment_person p where p.ref = s.ref and p.role = 'owner' and p.active) as homes,
      (select count(*)::int from fretgone.special_assessment_vote v where v.ref = s.ref and v.counted) as voted
    from fretgone.special_assessment s where s.ref in (${found})`;
  return voteSaid(row);
});

export type Meeting = { status: string; meeting_at: Date | string; directors: number; voted: number };
export const meetingSaid = (m: Meeting | undefined, now = Date.now()) => {
  if (!m) return "";
  if (m.status === "pending") return "waiting for their confirmation; no director contacted";
  if (m.status === "failed") return "it could not be set up";
  if (m.status === "sending") return "being set up now";
  return `${new Date(m.meeting_at).getTime() > now ? "scheduled for" : "the meeting time has passed:"} ${DAY(m.meeting_at)}; ${m.voted} of ${m.directors} directors have voted`;
};
const meetingStatus = (key: string) => mine(key, async (sql, where, who) => {
  const found = where === "email"
    ? sql`select b.id from fretgone.board_meeting b where b.initiator_email = ${who} order by b.created_at desc limit 1`
    : sql`select b.id from fretgone.funnel_event e join fretgone.board_meeting b on b.created_at between e.created_at - interval '6 minutes' and e.created_at and position(b.initiator_email in lower(e.detail)) > 0
        where e.flow = 'plate' and e.step = ${`web:${who}`} order by b.created_at desc limit 1`;
  const [row] = await sql<Meeting[]>`select b.status, b.meeting_at,
      (select count(*)::int from fretgone.board_meeting_member m where m.meeting_id = b.id) as directors,
      (select count(*)::int from fretgone.board_meeting_member m where m.meeting_id = b.id and m.voted_at is not null) as voted
    from fretgone.board_meeting b where b.id in (${found})`;
  return meetingSaid(row);
});

export type Invite = { name: string; ref: string; said: number; out: boolean };
export const inviteSaid = (rows: Invite[]) => rows.map((r) => `${r.name}: ${r.out ? "asked not to be part of it" : r.ref === "asked" ? "waiting for their yes, not written yet" : r.said ? "written to, and has answered" : "written to, no answer yet"}`).join("; ");
const inviteStatus = (key: string) => mine(key, async (sql, where, who) => {
  if (where !== "web") return "";
  const rows = await sql<{ ref: string; detail: string }[]>`select ref, detail from fretgone.funnel_event where flow = 'invite' and step = ${`web:${who}`} and ref <> 'dropped' order by id desc limit 5`;
  return inviteSaid(rows.map((r) => { const d = JSON.parse(r.detail) as { name: string; said?: unknown[]; out?: boolean }; return { name: d.name, ref: r.ref, said: d.said?.length ?? 0, out: Boolean(d.out) }; }));
});
