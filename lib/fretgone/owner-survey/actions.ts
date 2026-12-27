import "server-only";

import { bindStarter } from "@/workers/gmail/starter-talk.mjs";
import { amount, readOwners, Refused } from "@/lib/fretgone/assessment/actions";
import { formatWhen } from "@/lib/fretgone/board-meeting/rules";
import { recordStep } from "@/lib/fretgone/funnel";
import { emails, okEmail, text } from "@/lib/fretgone/violation/actions";
import { mail, overLimit, type Sql, withDb } from "@/lib/fretgone/violation/store";
import { answersOf, byLink, byOwner, canHold, closeSurvey, countOf, directorMail, inviteMail, manyOf, openSurvey, queueMail, sendSurveyMail, sharedMail, surveyResultMail, surveyStartMail, tooClose, withdrawnMail, withDues } from "@/workers/gmail/owner-survey.mjs";
import { DUES_QUESTION, homesOf, HOW, kindOf, PER, statementOf, tierText } from "@/workers/gmail/owner-survey-count.mjs";
import { MEETING_STATES } from "@/workers/gmail/special-meeting-states.mjs";
import { homeKey } from "@/workers/gmail/special-meeting.mjs";
import { newCaseRef, newPersonId, personFromKey } from "@/workers/gmail/violation-link.mjs";
import { isDirector, startDuesVote } from "./dues";
import { pickFiles } from "./files";
import { boardOf, recordsCase } from "./from-records";
import { type NewPicture, readPicture, savePictures } from "./pictures";

// 征求业主意见每一步的动作（2026-12-23）。流程和规矩见 workers/gmail/owner-survey.mjs 开头。
export type Option = { text: string; cost: number | null; per: string; does?: string; leaves?: string; pic?: string };
/** how、named、enough：签名、写一段话或只通知（read）、只问点名的几个人、够几户（owner-survey.mjs 开头第 12 条）。 */
export type How = "sign" | "write" | "read";
/** 普通征询：业主发起时记着是谁；many 是一户可以选多个；link 是靠邻居转链接凑的户；board 是查账信当初寄给了谁，records 是哪次索取，files 是给大家看的原件。 */
export type Asker = { by?: "owner"; name?: string; many?: boolean; link?: boolean; board?: string[]; records?: string; files?: string[]; how?: How; named?: boolean; enough?: number; statement?: string };
/** 每月会费那一种（2026-12-23）：谁发起、哪州、现在多少、各户份额、后来走法定那一步的案子编号。 */
export type Dues = { by: "owner" | "board"; name: string; state: string; kind: "hoa" | "condo"; now: number; weights?: Record<string, number>; vote?: string };
export type Survey = { ref: string; hoa_name: string; question: string; background: string; options: Option[]; stage: "draft" | "open" | "closed" | "cancelled"; close_at: Date; close_text: string; tz: string; sent_at: Date | null; closed_at: Date | null; shared_at: Date | null; share_note: string | null; dues?: Dues | null; asker?: Asker | null };
export type Person = { id: string; role: "board" | "owner"; name: string | null; email: string | null; unit: string | null; home: string | null; starter: boolean };
export type Answer = { home: string; choice: number; also: number[]; comment: string; person_id: string; by_board: boolean; held: boolean; at: Date };
type Body = Record<string, unknown>;
export { Refused };

const DAY = 864e5;
const must = (v: string, say: string) => { if (!v) throw new Refused(say); return v; };

export async function load(sql: Sql, key: string): Promise<{ s: Survey; me: Person; people: Person[]; answers: Answer[] } | null> {
  const id = personFromKey(key, "survey");
  if (!id) return null;
  const [who] = await sql<{ ref: string }[]>`select ref from fretgone.owner_survey_person where id=${id} and active`;
  if (!who) return null;
  const [s] = await sql<Survey[]>`select * from fretgone.owner_survey where ref=${who.ref}`;
  if (s) await withDues(sql, s);
  const people = await sql<Person[]>`select id, role, name, email, unit, home, starter from fretgone.owner_survey_person where ref=${who.ref} and active order by created_at, id`;
  const me = people.find((p) => p.id === id);
  if (!s || !me || (s.stage === "draft" && !me.starter)) return null;
  return { s, me, people, answers: (await answersOf(sql, who.ref)) as Answer[] };
}

/** 会费的几档：每档每户每月多少、修什么、不修什么。问题固定，不用他写。 */
function readTiers(b: Body) {
  const options: Option[] = (Array.isArray(b.options) ? b.options : []).slice(0, 4).map((x) => {
    const o = (x ?? {}) as Body;
    const line = (v: unknown) => text(v, 400).replace(/\s+/g, " ");
    return { cost: amount(o.cost, "Write each monthly amount as a number."), per: "month", does: line(o.does), leaves: line(o.leaves), text: tierText({ does: line(o.does), leaves: line(o.leaves) }) };
  }).filter((o) => o.cost || o.does);
  if (options.length < 2) throw new Refused("Write at least two amounts.");
  if (options.some((o) => !o.cost || !o.does)) throw new Refused("Give every choice a monthly amount and say what it pays for.");
  if (new Set(options.map((o) => o.cost)).size < options.length) throw new Refused("Two of the amounts are the same.");
  return { question: DUES_QUESTION, background: text(b.background, 4000), options, pictures: [] as NewPicture[] };
}

/** 问题、说明、方案、截止：发起和改草稿共用。had：草稿里已经有的图，留着的只传编号。 */
function readContent(b: Body, had: string[] = []) {
  const pictures: NewPicture[] = [];
  const options: Option[] = (Array.isArray(b.options) ? b.options : []).slice(0, 6).map((x) => {
    const o = (x ?? {}) as Body;
    const words = text(o.text, 500).replace(/\s+/g, " ");
    const raw = text(typeof o.cost === "number" ? String(o.cost) : o.cost, 30).replace(/[$,\s]/g, "");
    const cost = raw ? Number(raw) : null;
    if (cost !== null && (!Number.isFinite(cost) || cost < 0 || cost > 1e9)) throw new Refused("Write each cost as a number, or leave it empty.");
    const fresh = words ? readPicture(o.image) : null;
    if (fresh) pictures.push(fresh);
    const pic = fresh?.id ?? had.find((id) => id === o.pic);
    return { ...(pic ? { pic } : {}), text: words, cost: cost === null ? null : Math.round(cost * 100) / 100, per: text(o.per, 10) in PER ? text(o.per, 10) : "once" };
  }).filter((o) => o.text);
  if (options.length < 2) throw new Refused("Write at least two choices.");
  if (new Set(options.map((o) => o.text.toLowerCase())).size < options.length) throw new Refused("Two of the choices say the same thing.");
  return { question: must(text(b.question, 300).replace(/\s+/g, " "), "Write the question."), background: text(b.background, 4000), options, pictures };
}

/** 签名、写一段话、只通知的：一个标题，一段给人看的正文，没有选项。 */
function readRequest(b: Body, how: How) {
  const background = text(b.background, 4000);
  if (how === "sign") must(background, "Write what people are asked to sign.");
  if (how === "read") must(background, "Write what people should read.");
  return { question: must(text(b.question, 300).replace(/\s+/g, " "), "Write what it is about."), background, options: [{ text: HOW[how].yes, cost: null, per: "once" }] as Option[], pictures: [] as NewPicture[] };
}
/** 只问点名的几个人：一行一个“名字, 邮箱”，一人算一份。 */
function readPeople(raw: string) {
  const seen = new Set<string>();
  return raw.split("\n").map((l) => l.trim()).filter(Boolean).slice(0, 40).map((line) => {
    const email = (/[^\s,;<>]+@[^\s,;<>]+/.exec(line)?.[0] ?? "").toLowerCase();
    if (!okEmail(email)) throw new Refused(`Give a name and an email address for each person: ${line.slice(0, 60)}`);
    if (seen.has(email)) throw new Refused(`${email} is on the list twice.`);
    seen.add(email);
    const name = line.replace(/<?[^\s,;<>]+@[^\s,;<>]+>?/, "").replace(/[\s,;]+/g, " ").trim().slice(0, 100) || email;
    return { name, email, unit: name, home: `p:${email}`, share: 0, weight: 1 };
  });
}

function readClose(b: Body, zone: string) {
  const tz = zone || "America/Los_Angeles";
  try { new Intl.DateTimeFormat("en-US", { timeZone: tz }); } catch { throw new Refused("Unknown time zone."); }
  const at = new Date(text(b.closeAt, 40));
  if (Number.isNaN(at.getTime())) throw new Refused("Pick the last day to answer.");
  if (at.getTime() < Date.now() + 2 * DAY) throw new Refused("Give owners at least three days to answer.");
  if (at.getTime() > Date.now() + 61 * DAY) throw new Refused("Pick a last day within the next 60 days.");
  return { at, tz, said: formatWhen(at, tz) };
}

/** 董事填好：只给他自己发一封信，业主和别的董事都还没被联系。 */
export async function startSurvey(b: Body, ip: string, team: boolean) {
  const hoa = must(text(b.hoaName, 200), "Write the association’s name.");
  const name = must(text(b.name, 100), "Write your name.");
  const mine = text(b.email, 254).toLowerCase();
  if (!okEmail(mine)) throw new Refused("Check your email address.");
  const others = emails(b.directors).filter((e) => e !== mine);
  if (others.length > 14 || !others.every(okEmail)) throw new Refused("Check the other directors’ email addresses.");
  const setsDues = b.dues === true;
  const how = !setsDues && (b.how === "sign" || b.how === "write" || b.how === "read") ? b.how : null;
  const named = !setsDues && b.named === true;
  const enough = how === "sign" && Number.isInteger(Number(b.enough)) && Number(b.enough) > 0 ? Math.min(Number(b.enough), 5000) : 0;
  const statement = how === "write" && (MEETING_STATES as readonly string[]).includes(text(b.statement, 40)) ? text(b.statement, 40) : "";
  const c = setsDues ? readTiers(b) : how ? readRequest(b, how) : readContent(b);
  const close = readClose(b, text(b.tz, 60));
  const owners = named ? readPeople(text(b.owners, 8000)) : readOwners(text(b.owners, 60_000));
  const by = b.by === "owner" || (setsDues && b.by !== "board") ? "owner" as const : "board" as const;
  // 发起的业主自己也是一户，也要选；名单里没有他，就少算一户。
  if (by === "owner" && !named && !owners.some((o) => o.email === mine)) throw new Refused("Put your own home on the list too, with your email, so it counts.");
  let dues: Dues | null = null;
  if (setsDues) {
    const state = text(b.state, 40);
    if (!(MEETING_STATES as readonly string[]).includes(state)) throw new Refused("Choose your state.");
    const now = amount(b.now, "Write today’s monthly dues as a number.");
    if (!now) throw new Refused("Write today’s monthly dues.");
    dues = { by, name, state, kind: b.kind === "condo" ? "condo" : "hoa", now, ...(owners.some((o) => o.share > 0) ? { weights: Object.fromEntries(owners.map((o) => [o.home, o.weight])) } : {}) };
  }
  const ownerHomes = homesOf(owners.map((o) => ({ ...o, role: "owner" })));
  const homes = ownerHomes.length;
  // 业主手里常常没有名单：只有自己家也能开始，邻居从转发的链接加进来。会费那一种要按全部户数算，不行。
  const link = by === "owner" && !setsDues && !named && homes < 2;
  if (homes < 2 && !link && !named) throw new Refused("Enter at least two homes.");
  if (named && enough > homes) throw new Refused("More signatures are set as enough than there are people on the list.");
  if (!owners.some((o) => o.email)) throw new Refused("Enter at least one owner’s email address.");
  const ref = newCaseRef();
  const first = { id: newPersonId(), name, email: mine };
  await withDb(async (sql) => {
    const from = by === "owner" && !setsDues ? text(b.from, 120) : "";
    const asked = from ? await boardOf(sql, from) : [];
    const records = recordsCase(from);
    if (await overLimit(sql, `survey-ip:${ip}`, team ? 50 : 5) || await overLimit(sql, `survey-from:${mine}`, team ? 50 : 5)) throw new Refused("Please try again tomorrow.");
    await sql.begin(async (tx) => {
      const db = tx as unknown as Sql;
      await db`insert into fretgone.owner_survey (ref, hoa_name, question, background, options, close_at, close_text, tz, test)
        values (${ref}, ${hoa}, ${c.question}, ${c.background}, ${db.json(c.options)}, ${close.at}, ${close.said}, ${close.tz}, ${team || b.test === true})`;
      const many = b.many === true;
      const extra: Dues | Asker | null = dues ?? (by === "owner" || many || how || named ? { ...(by === "owner" ? { by, name } : {}), ...(how ? { how } : {}), ...(statement ? { statement } : {}), ...(named ? { named } : {}), ...(enough ? { enough } : {}), ...(many ? { many } : {}), ...(link ? { link } : {}), ...(asked.length ? { board: asked } : {}), ...(records ? { records } : {}) } : null);
      if (extra) await db`insert into fretgone.owner_dues (ref, data) values (${ref}, ${db.json(extra)})`;
      await savePictures(db, ref, c);
      await db`insert into fretgone.owner_survey_person (id, ref, role, name, email, starter) values (${first.id}, ${ref}, 'board', ${name}, ${mine}, true)`;
      for (const e of others) await db`insert into fretgone.owner_survey_person (id, ref, role, email) values (${newPersonId()}, ${ref}, 'board', ${e})`;
      for (const o of owners) await db`insert into fretgone.owner_survey_person (id, ref, role, name, email, unit, home) values (${newPersonId()}, ${ref}, 'owner', ${o.name || null}, ${o.email || null}, ${o.unit}, ${o.home})`;
    });
  });
  if (await mail(mine, surveyStartMail({ ref, question: c.question, background: c.background, options: c.options, close_text: close.said, dues, asker: by === "owner" || b.many === true || how || named ? { ...(by === "owner" ? { by, name } : {}), ...(how ? { how } : {}), ...(statement ? { statement } : {}), named, enough, many: b.many === true, ...(link ? { link } : {}) } : null }, first, ownerHomes, ownerHomes.filter((h: { people: { email?: string | null }[] }) => !h.people.some((p) => p.email)).length)) === "failed") {
    await withDb((sql) => sql`delete from fretgone.owner_survey where ref=${ref} and stage='draft'`).catch(() => {});
    throw new Refused("We could not send the email. Check your address and try again.");
  }
  await recordStep("owner_survey", "started", ref);
  return ref;
}

/** 记下这份征询是从哪个浏览器发起的：收齐或到期时，好接回那段对话（workers/gmail/owner-survey.mjs）。记不上不影响发起。 */
export const noteSurveyTap = (ref: string, vid: string) =>
  withDb((sql) => sql`insert into fretgone.funnel_event (flow, step, ref, vid) values ('survey_ref', 'tap', ${ref}, ${vid})`).catch((e) => console.warn("survey tap not noted", e instanceof Error ? e.message.slice(0, 120) : "unknown"));

/** 排好的信在网页回应之后接着寄；没寄完的由收信程序每 10 分钟接手。 */
export const flushSurvey = (ref: string) => withDb((sql) => sendSurveyMail({ db: sql, send: mail, ref, until: Date.now() + 40_000 }));

export async function act(key: string, b: Body, vid?: string | null): Promise<{ said: string; ref: string }> {
  return withDb(async (sql) => {
    const x = await load(sql, key);
    if (!x) throw new Refused("This link does not open anything. Check that you copied all of it.");
    const { s, me, people } = x;
    const { ref } = s;
    const done = (said: string) => ({ said, ref });
    const homes = homesOf(people);
    const owners = people.filter((p) => p.role === "owner");
    const starter = people.find((p) => p.starter);
    const open = s.stage === "open" && new Date(s.close_at) > new Date();
    const board = () => { if (me.role !== "board") throw new Refused("Only the board can do that."); };
    const many = manyOf(s);
    /** 选了哪几个：第一个记在回答那一行，其余的另记。只能选一个的，多了就不收。 */
    const pick = () => {
      const all = [...new Set(text(b.choice, 40).split(",").map((x) => Number(x.trim() || "x")))].sort((x, y) => x - y);
      if (all.some((n) => !Number.isInteger(n) || n < 0 || n > s.options.length) || (!many && all.length > 1)) throw new Refused(many ? "Choose at least one of the answers." : "Choose one of the answers.");
      if (all[0] === 0 && all.length > 1) throw new Refused("“None of these” cannot go together with another choice.");
      return { first: all[0], also: all.slice(1) };
    };
    const saveAlso = async (db: Sql, home: string, also: number[]) => {
      await db`delete from fretgone.owner_survey_also where ref=${ref} and home=${home}`;
      for (const n of also) await db`insert into fretgone.owner_survey_also (ref, home, choice) values (${ref}, ${home}, ${n})`;
    };
    const tx = <T,>(fn: (db: Sql) => Promise<T>) => sql.begin((t) => fn(t as unknown as Sql)) as Promise<T>;

    switch (String(b.action)) {
      case "answer": {
        if (me.role !== "owner" || !me.home) throw new Refused("Only owners answer here.");
        if (!open) throw new Refused("The survey has closed.");
        const { home } = me;
        const { how, named } = kindOf(s);
        if (how === "read") throw new Refused("There is nothing to answer here.");
        const { first, also } = pick();
        // 签名要他自己写全名；写一段话的，空着不算答。
        const statement = statementOf(s);
        const said = text(how === "sign" ? b.name : b.comment, how === "sign" ? 100 : statement ? 6000 : 2000).trim();
        // 证人陈述：他自己打的全名和“亲眼所见”两样齐了才收；名字记到他本人名下，打印在陈述书上。
        const witness = statement && first ? text(b.name, 100).replace(/\s+/g, " ").trim() : "";
        if (statement && first && !/\p{L}{2,}/u.test(witness)) throw new Refused("Type your full name.");
        if (statement && first && !b.seen) throw new Refused("A statement can only say what you saw or heard yourself. Tick the box if it does.");
        if (how === "sign" && first && !/\p{L}{2,}/u.test(said)) throw new Refused("Type your full name to sign.");
        if (how === "write" && first && !said) throw new Refused("Write your answer.");
        await tx(async (db) => {
          const [ok] = await db`insert into fretgone.owner_survey_answer (ref, home, choice, comment, person_id, held)
            select ref, ${home}, ${first}, ${how === "sign" && !first ? "" : said}, ${me.id}, ${canHold(s) && Boolean(b.hold)} from fretgone.owner_survey where ref=${ref} and stage='open'
            on conflict (ref, home) do update set choice=excluded.choice, comment=excluded.comment, person_id=excluded.person_id, held=excluded.held, by_board=false, at=now() returning home`;
          if (!ok) throw new Refused("The survey has closed.");
          if (witness) await db`update fretgone.owner_survey_person set name=${witness} where id=${me.id}`;
          await saveAlso(db, home, also);
        });
        await recordStep("owner_survey", "answered", ref);
        return done(how === "sign" ? (first ? "You signed. Thank you." : named ? "Noted. You have not signed." : "Noted. Your home has not signed.") : "Your answer is in. Thank you.");
      }
      case "opened": {
        // 只通知的那种：这一户打开过自己那页。由页面里的脚本调，一户只记一次（owner-survey.mjs 开头第 13 条）。
        if (kindOf(s).how === "read" && open && me.role === "owner" && me.home) await sql`insert into fretgone.owner_survey_answer (ref, home, choice, comment, person_id) values (${ref}, ${me.home}, 1, '', ${me.id}) on conflict (ref, home) do nothing`;
        return done("");
      }
      case "edit": {
        board();
        const { how } = kindOf(s);
        const c = s.dues ? readTiers(b) : how ? readRequest(b, how) : readContent(b, s.options.flatMap((o) => o.pic ?? []));
        const close = readClose(b, s.tz);
        await tx(async (db) => {
          const [ok] = await db`update fretgone.owner_survey set question=${c.question}, background=${c.background}, options=${sql.json(c.options)}, close_at=${close.at}, close_text=${close.said} where ref=${ref} and stage='draft' returning ref`;
          if (!ok) throw new Refused("The survey has already gone out, so the wording can no longer change.");
          await savePictures(db, ref, c);
          if (!s.dues && !how) {
            const extra = { many: b.many === true };
            await db`insert into fretgone.owner_dues (ref, data) values (${ref}, ${db.json(extra)}) on conflict (ref) do update set data = owner_dues.data || excluded.data`;
          }
        });
        return done("Saved.");
      }
      case "send": {
        board();
        if (s.stage !== "draft") throw new Refused("This has already been sent.");
        if (tooClose(s)) throw new Refused("The last day is now too close. Change it first.");
        await tx(async (db) => {
          if (!(await openSurvey(db, s, people, me.starter))) throw new Refused("This has already been sent.");
        });
        if (me.starter && me.email) await bindStarter(sql, ref, vid, me.email);
        await recordStep("owner_survey", "sent", ref, String(homes.length));
        return done(byLink(s) ? "It is open. The link to pass on is on this page, and in your email." : "It is on its way to the owners.");
      }
      case "enter": {
        // 当面、电话或纸条答的那户，董事替他记；业主自己在页面上答过的不能盖。
        board();
        if (kindOf(s).how === "sign") throw new Refused("A signature has to come from the person. Ask them to open their own link.");
        if (kindOf(s).how === "read") throw new Refused("There is nothing to answer here.");
        if (statementOf(s)) throw new Refused("A statement has to be written by the person who saw it. Ask them to open their own link.");
        if (!open) throw new Refused("The survey has closed.");
        const home = homes.find((h) => h.home === text(b.home, 200));
        if (!home) throw new Refused("Choose a home.");
        const { first, also } = pick();
        await tx(async (db) => {
          const [ok] = await db`insert into fretgone.owner_survey_answer (ref, home, choice, comment, person_id, by_board)
          select ref, ${home.home}, ${first}, ${text(b.comment, 2000)}, ${me.id}, true from fretgone.owner_survey where ref=${ref} and stage='open'
          on conflict (ref, home) do update set choice=excluded.choice, comment=excluded.comment, person_id=excluded.person_id, at=now() where owner_survey_answer.by_board returning home`;
          if (!ok) throw new Refused("That home already answered on its own page.");
          await saveAlso(db, home.home, also);
        });
        return done(`Entered for ${home.unit}.`);
      }
      case "contact": {
        // 换邮箱等于换人：旧链接作废。那位已经答过就不换。
        board();
        if (s.stage !== "draft" && !open) throw new Refused("The survey has closed.");
        const old = owners.find((p) => p.id === text(b.id, 40));
        const to = text(b.email, 254).toLowerCase();
        if (!old || !okEmail(to)) throw new Refused("Check the email address.");
        if (kindOf(s).how !== "read" && x.answers.some((a) => a.person_id === old.id)) throw new Refused("That owner has already answered.");
        const p: Person = { ...old, id: newPersonId(), email: to };
        await tx(async (db) => {
          const [gone] = await db`update fretgone.owner_survey_person set active=false where id=${old.id} and active returning id`;
          if (!gone) throw new Refused("Please reload the page and try again.");
          await db`delete from fretgone.owner_survey_mail where person_id=${old.id} and status='queued'`;
          await db`insert into fretgone.owner_survey_person (id, ref, role, name, email, unit, home, created_at) select ${p.id}, ref, role, name, ${to}, unit, home, created_at from fretgone.owner_survey_person where id=${old.id}`;
          if (s.stage === "open") await queueMail(db, ref, [{ p, m: inviteMail(s, p, starter, homes.length) }]);
        });
        return done(s.stage === "open" ? "Changed. The survey is on its way there." : "Changed.");
      }
      case "extend": {
        board();
        const close = readClose(b, s.tz);
        if (!open || close.at <= new Date(s.close_at)) throw new Refused("Pick a day after the current last day.");
        const [ok] = await sql`update fretgone.owner_survey set close_at=${close.at}, close_text=${close.said} where ref=${ref} and stage='open' returning ref`;
        if (!ok) throw new Refused("The survey has closed.");
        return done(`Open until ${close.said}.`);
      }
      case "close":
        board();
        if (!await closeSurvey({ db: sql, ref })) throw new Refused("The survey is not open.");
        await recordStep("owner_survey", "closed", ref);
        return done("Closed. Every director gets the result by email.");
      case "share": {
        board();
        if (s.stage !== "closed") throw new Refused("Close the survey first.");
        const answers = (await answersOf(sql, ref)) as Answer[];
        await tx(async (db) => {
          const [now] = await db<Survey[]>`update fretgone.owner_survey set shared_at=now(), share_note=${text(b.note, 3000)} where ref=${ref} and stage='closed' and shared_at is null returning *`;
          if (!now) throw new Refused("The owners already have the result.");
          const count = countOf(s, homes, answers);
          await queueMail(db, ref, owners.map((p) => ({ p, m: sharedMail({ ...now, dues: s.dues, asker: s.asker }, p, count) })));
        });
        await recordStep("owner_survey", "shared", ref);
        return done("The totals are on their way to every owner.");
      }
      case "cancel": {
        board();
        await tx(async (db) => {
          const [off] = await db`update fretgone.owner_survey set stage='cancelled', closed_at=now() where ref=${ref} and stage in ('draft', 'open') returning ref`;
          if (!off) throw new Refused("This can no longer be stopped.");
          // 还没寄出的不寄了；只告诉已经收到信的人。
          await db`delete from fretgone.owner_survey_mail where ref=${ref} and status='queued'`;
          const got = new Set((await db<{ person_id: string }[]>`select distinct person_id from fretgone.owner_survey_mail where ref=${ref} and status in ('sent', 'sending', 'unsure')`).map((r) => r.person_id));
          await queueMail(db, ref, people.filter((p) => p.id !== me.id && got.has(p.id)).map((p) => ({ p, m: withdrawnMail(s, p) })));
        });
        return done("Stopped.");
      }
      case "directors": {
        // 业主发起的，把董事请进来：他们看得到结果，也只有他们能接着走法定那一步。
        board();
        if (!(s.dues || byOwner(s)) || !["open", "closed"].includes(s.stage)) throw new Refused("Send it to the owners first.");
        const known = new Set(people.filter((p) => p.role === "board" && !(p.starter && byOwner(s))).map((p) => p.email));
        const add = emails(b.directors).filter((e) => !known.has(e));
        if (!add.length || !add.every(okEmail)) throw new Refused("Check the directors’ email addresses.");
        if (known.size + add.length > 15) throw new Refused("That is more directors than we can add.");
        if (add.includes(me.email ?? "")) throw new Refused("Enter another director’s address, not your own.");
        const count = countOf(s, homes, x.answers);
        await tx(async (db) => {
          for (const e of add) {
            const p: Person = { id: newPersonId(), role: "board", name: null, email: e, unit: null, home: null, starter: false };
            await db`insert into fretgone.owner_survey_person (id, ref, role, email) values (${p.id}, ${ref}, 'board', ${e})`;
            await queueMail(db, ref, [{ p, m: s.stage === "closed" ? surveyResultMail(s, p, count) : directorMail(s, p, starter) }]);
          }
        });
        await recordStep(s.dues ? "owner_dues" : "owner_survey", "board_invited", ref, String(add.length));
        return done("They are on the page now, and the email is on its way.");
      }
      case "files": {
        // 要来的原件给不给大家看，只有发起人能定，随时能加能收回（见 files.ts）。
        if (!me.starter || !s.asker?.records || s.stage === "cancelled") throw new Refused("Only the owner who asked can do that.");
        const files = await pickFiles(sql, s, people, (Array.isArray(b.files) ? b.files : []).map((f) => text(f, 20)));
        await sql`update fretgone.owner_dues set data = data || ${sql.json({ files })} where ref=${ref}`;
        await recordStep("owner_survey", "files", ref, String(files.length));
        return done(files.length ? `Saved. Every home can open ${files.length === 1 ? "that file" : `those ${files.length} files`} on its page.` : "Saved. Only you can open the files.");
      }
      case "adopt": {
        if (!s.dues || !isDirector(s, me)) throw new Refused("Only a director can start this step.");
        if (s.stage !== "closed") throw new Refused("Close the count first.");
        await startDuesVote(sql, s, me, people, b);
        return done("The notice is written. Open it from this page, read it and approve it. The other directors have their own link by email.");
      }
      default: throw new Refused("Please try again.");
    }
  });
}

/** 邻居转来的链接：打开看到问题、背景和选项，填门牌和邮箱就加进来（2026-12-23，见 owner-survey.mjs 开头第 10 条）。 */
export async function loadJoin(sql: Sql, key: string): Promise<{ s: Survey; starter: Person; people: Person[] } | null> {
  const id = personFromKey(key, "survey-join");
  if (!id) return null;
  const [who] = await sql<{ ref: string }[]>`select ref from fretgone.owner_survey_person where id=${id} and active and starter`;
  if (!who) return null;
  const [s] = await sql<Survey[]>`select * from fretgone.owner_survey where ref=${who.ref}`;
  if (!s || s.stage === "draft") return null;
  await withDues(sql, s);
  if (s.dues || !byOwner(s)) return null;
  const people = await sql<Person[]>`select id, role, name, email, unit, home, starter from fretgone.owner_survey_person where ref=${who.ref} and active order by created_at, id`;
  const starter = people.find((p) => p.id === id);
  return starter ? { s, starter, people } : null;
}

export async function joinSurvey(key: string, b: Body, ip: string, team: boolean): Promise<string> {
  const unit = must(text(b.unit, 100).replace(/\s+/g, " "), "Write your unit or address.");
  const home = must(homeKey(unit), "We could not read that unit or address.");
  const email = text(b.email, 254).toLowerCase();
  if (!okEmail(email)) throw new Refused("Check your email address.");
  return withDb(async (sql) => {
    const x = await loadJoin(sql, key);
    if (!x) throw new Refused("This link does not open anything. Check that you copied all of it.");
    const { s, starter } = x;
    // 同一栋楼常常共用一个网络地址，放宽一点；同一个邮箱收紧，免得被人拿来寄垃圾信。
    if (await overLimit(sql, `survey-join-ip:${ip}`, team ? 200 : 40) || await overLimit(sql, `survey-join-to:${email}`, team ? 50 : 4)) throw new Refused("Please try again tomorrow.");
    await sql.begin(async (tx) => {
      const db = tx as unknown as Sql;
      // 锁住这一件，两个人同时加同一户时后到的看得见先到的。
      const [open] = await db`select ref from fretgone.owner_survey where ref=${s.ref} and stage='open' and close_at > now() for update`;
      if (!open) throw new Refused("This has closed.");
      const owners = await db<Person[]>`select id, role, name, email, unit, home, starter from fretgone.owner_survey_person where ref=${s.ref} and role='owner' and active order by created_at, id`;
      const same = owners.filter((p) => p.home === home);
      const again = same.find((p) => p.email?.toLowerCase() === email);
      if (same.length && !again) throw new Refused(`That home is already on the page, and one answer counts per home. If it is yours, ask ${starter.name || "the owner who sent you this"} to correct the email.`);
      if (!again && owners.length >= 600) throw new Refused("We can take up to 600 owners.");
      const p: Person = again ?? { id: newPersonId(), role: "owner", name: text(b.name, 100) || null, email, unit, home, starter: false };
      if (!again) {
        await db`insert into fretgone.owner_survey_person (id, ref, role, name, email, unit, home) values (${p.id}, ${s.ref}, 'owner', ${p.name}, ${email}, ${unit}, ${home})`;
        await db`update fretgone.owner_dues set data = data || '{"link": true}'::jsonb where ref=${s.ref}`;
      }
      await queueMail(db, s.ref, [{ p, m: inviteMail(s, p, starter, homesOf(owners).length) }]);
    });
    await recordStep("owner_survey", "joined", s.ref);
    return s.ref;
  });
}
