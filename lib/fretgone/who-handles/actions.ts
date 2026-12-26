import "server-only";

import { recordStep } from "@/lib/fretgone/funnel";
import { okEmail, Refused, text } from "@/lib/fretgone/violation/actions";
import { mail, overLimit, type Sql, withDb } from "@/lib/fretgone/violation/store";
import { addedMail, answeredMail, answersOf, inviteMail, itemsOf, newsToStarter, peopleOf, queueMail, replyToStarter, sendWhoMail, settle, startMail, stoppedMail } from "@/workers/gmail/who-handles.mjs";
import { bindStarter } from "@/workers/gmail/starter-talk.mjs";
import { label, linesOf } from "@/workers/gmail/who-handles-lines.mjs";
import { newCaseRef, newPersonId, personFromKey } from "@/workers/gmail/violation-link.mjs";

// 各方各认各的事，每一步的动作（2026-12-23）。流程和规矩见 workers/gmail/who-handles.mjs 开头。
export type Stage = "draft" | "open" | "follow" | "final" | "agreed" | "closed" | "cancelled";
export type Case = { ref: string; place: string; background: string; stage: Stage; reply_at: Date; follow_at: Date | null; tz: string; sent_at: Date | null };
export type Person = { id: string; name: string | null; part: string; email: string; starter: boolean; created_at: Date };
export type Item = { id: string; n: number; text: string; suggest: string | null; done_at: Date | null };
export type Answer = { item_id: string; person_id: string; mine: boolean; note: string; by_date: string | null; at: Date };
type Body = Record<string, unknown>;
export { Refused };

const DAY = 864e5;
const MOST = 8;
const line = (v: unknown, max: number) => text(v, max).replace(/\s+/g, " ");
const must = (v: string, say: string) => { if (!v) throw new Refused(say); return v; };
const live = (s: Stage) => ["open", "follow", "final", "agreed"].includes(s);

export async function load(sql: Sql, key: string) {
  const id = personFromKey(key, "who");
  if (!id) return null;
  const [at] = await sql<{ ref: string }[]>`select ref from fretgone.who_person where id=${id} and active`;
  if (!at) return null;
  const [c] = await sql<Case[]>`select * from fretgone.who_case where ref=${at.ref}`;
  const people = (await peopleOf(sql, at.ref)) as Person[];
  const me = people.find((p) => p.id === id);
  if (!c || !me || (c.stage === "draft" && !me.starter)) return null;
  return { c, me, people, items: (await itemsOf(sql, at.ref)) as Item[], answers: (await answersOf(sql, at.ref)) as Answer[] };
}

type Others = { part: string; name: string; email: string }[];
/** 哪几件事、有哪几方、哪天前回：发起和改草稿共用。每件事“觉得该谁办”记的是第几方（从 0 数），空着就是说不准。 */
function readContent(b: Body, mine: string) {
  const place = must(line(b.place, 200), "Write the address or place this is about.");
  const others: Others = (Array.isArray(b.others) ? b.others : []).slice(0, MOST).map((x) => {
    const o = (x ?? {}) as Body;
    return { part: line(o.part, 80), name: line(o.name, 100), email: text(o.email, 254).toLowerCase() };
  });
  if (!others.length) throw new Refused("Add at least one other person.");
  if (others.length > MOST - 1) throw new Refused("That is more people than we can add.");
  for (const o of others) {
    if (!o.part) throw new Refused("Say who each person is, such as the leasing company.");
    if (!okEmail(o.email)) throw new Refused(`Check the email address for ${o.part}.`);
    if (o.email === mine) throw new Refused("Enter the other person’s address, not your own.");
  }
  if (new Set(others.map((o) => o.email)).size < others.length) throw new Refused("Two people have the same email address.");
  const items = (Array.isArray(b.items) ? b.items : []).slice(0, 12).map((x) => {
    const o = (x ?? {}) as Body;
    const n = Number(o.who);
    return { text: line(o.text, 500), who: o.who !== "" && o.who !== null && o.who !== undefined && Number.isInteger(n) && n >= 0 && n < others.length ? n : null };
  }).filter((i) => i.text);
  if (!items.length) throw new Refused("Write at least one matter.");
  const tz = text(b.tz, 60) || "America/Los_Angeles";
  try { new Intl.DateTimeFormat("en-US", { timeZone: tz }); } catch { throw new Refused("Unknown time zone."); }
  const at = new Date(text(b.replyAt, 40));
  if (Number.isNaN(at.getTime())) throw new Refused("Pick the last day to answer.");
  if (at.getTime() < Date.now() + 2 * DAY) throw new Refused("Give them at least three days to answer.");
  if (at.getTime() > Date.now() + 61 * DAY) throw new Refused("Pick a last day within the next 60 days.");
  return { place, background: text(b.background, 3000), others, items, at, tz };
}

/** 发起人以外的人和每一行，整份写进去；改草稿时先删旧的。 */
async function writeList(db: Sql, ref: string, c: ReturnType<typeof readContent>) {
  await db`delete from fretgone.who_item where ref=${ref}`;
  await db`delete from fretgone.who_person where ref=${ref} and not starter`;
  const ids: string[] = [];
  for (const o of c.others) {
    const id = newPersonId();
    ids.push(id);
    await db`insert into fretgone.who_person (id, ref, part, name, email) values (${id}, ${ref}, ${o.part}, ${o.name || null}, ${o.email})`;
  }
  for (const [i, x] of c.items.entries()) await db`insert into fretgone.who_item (id, ref, n, text, suggest) values (${newPersonId()}, ${ref}, ${i + 1}, ${x.text}, ${x.who === null ? null : ids[x.who]})`;
}

/** 发起人填好：只给他自己发一封信，别的人都还没被联系。 */
export async function startWho(b: Body, ip: string, team: boolean) {
  const mine = text(b.email, 254).toLowerCase();
  const name = must(line(b.name, 100), "Write your name.");
  const part = must(line(b.part, 80), "Say who you are in this, such as the tenant.");
  if (!okEmail(mine)) throw new Refused("Check your email address.");
  const c = readContent(b, mine);
  const ref = newCaseRef();
  const me = { id: newPersonId(), name, part, email: mine };
  await withDb(async (sql) => {
    if (await overLimit(sql, `who-ip:${ip}`, team ? 50 : 5) || await overLimit(sql, `who-from:${mine}`, team ? 50 : 5)) throw new Refused("Please try again tomorrow.");
    await sql.begin(async (tx) => {
      const db = tx as unknown as Sql;
      await db`insert into fretgone.who_case (ref, place, background, reply_at, tz, test) values (${ref}, ${c.place}, ${c.background}, ${c.at}, ${c.tz}, ${team || b.test === true})`;
      await db`insert into fretgone.who_person (id, ref, part, name, email, starter) values (${me.id}, ${ref}, ${part}, ${name}, ${mine}, true)`;
      await writeList(db, ref, c);
    });
  });
  if (await mail(mine, startMail({ ref }, me)) === "failed") {
    await withDb((sql) => sql`delete from fretgone.who_case where ref=${ref} and stage='draft'`).catch(() => {});
    throw new Refused("We could not send the email. Check your address and try again.");
  }
  await recordStep("who_handles", "started", ref);
}

/** 排好的信在网页回应之后接着寄；没寄完的由收信程序每 10 分钟接手。 */
export const flushWho = (ref: string) => withDb((sql) => sendWhoMail({ db: sql, send: mail, ref, until: Date.now() + 40_000 }));

export type Due = { vid: string; id: number };
export async function act(key: string, b: Body, vid: string | null = null): Promise<{ said: string; ref: string; due: Due[] }> {
  return withDb(async (sql) => {
    const due: Due[] = [];
    const take = (d: Due) => due.push(d);
    const x = await load(sql, key);
    if (!x) throw new Refused("This link does not open anything. Check that you copied all of it.");
    const { c, me, people, items } = x;
    const { ref } = c;
    const starter = people.find((p) => p.starter) as Person;
    const done = (said: string) => ({ said, ref, due });
    const mineOnly = () => { if (!me.starter) throw new Refused(`Only ${label(starter)} can do that.`); };
    const running = () => { if (!live(c.stage)) throw new Refused("This list is closed."); };
    const tx = <T,>(fn: (db: Sql) => Promise<T>) => sql.begin((t) => fn(t as unknown as Sql)) as Promise<T>;
    /** 同一件事的动作排队做：两个人同时答，状态不会算错。 */
    const lock = async (db: Sql) => { const [now] = await db<Case[]>`select * from fretgone.who_case where ref=${ref} for update`; if (!now || !live(now.stage)) throw new Refused("This list is closed."); return now; };

    switch (String(b.action)) {
      case "edit": {
        mineOnly();
        const next = readContent(b, me.email);
        await tx(async (db) => {
          const [ok] = await db`update fretgone.who_case set place=${next.place}, background=${next.background}, reply_at=${next.at}, tz=${next.tz} where ref=${ref} and stage='draft' returning ref`;
          if (!ok) throw new Refused("The list has already gone out, so the wording can no longer change.");
          await writeList(db, ref, next);
        });
        return done("Saved.");
      }
      case "send": {
        mineOnly();
        if (c.stage !== "draft") throw new Refused("This has already been sent.");
        if (new Date(c.reply_at).getTime() < Date.now() + 2 * DAY) throw new Refused("The last day is now too close. Change it first.");
        for (const p of people) if (!p.starter && await overLimit(sql, `who-to:${p.email}`, 10)) throw new Refused("Please try again tomorrow.");
        await tx(async (db) => {
          const [now] = await db<Case[]>`update fretgone.who_case set stage='open', sent_at=now() where ref=${ref} and stage='draft' returning *`;
          if (!now) throw new Refused("This has already been sent.");
          await queueMail(db, ref, people.filter((p) => !p.starter).map((p) => ({ p, m: inviteMail(now, p, people, items) })));
        });
        await bindStarter(sql, ref, vid, me.email);
        await recordStep("who_handles", "sent", ref, String(people.length - 1));
        return done("It is on its way to everyone.");
      }
      case "answer": {
        running();
        if (await overLimit(sql, `who-act:${me.id}`, 30)) throw new Refused("Please try again tomorrow.");
        const list = (Array.isArray(b.answers) ? b.answers : []) as Body[];
        const got = items.filter((i) => !i.done_at).flatMap((i) => {
          const a = list.find((y) => y?.item === i.id);
          if (!a || (a.mine !== "yes" && a.mine !== "no")) return [];
          const mine = a.mine === "yes";
          const note = text(a.note, 1000);
          const by = mine ? text(a.by, 10) : "";
          if (mine && (!/^\d{4}-\d{2}-\d{2}$/.test(by) || Number.isNaN(Date.parse(by)))) throw new Refused(`Line ${i.n}: give the date you will do it by.`);
          if (mine && (Date.parse(by) < Date.now() - DAY || Date.parse(by) > Date.now() + 370 * DAY)) throw new Refused(`Line ${i.n}: pick a date from today to a year from now.`);
          if (!mine && note.length < 5) throw new Refused(`Line ${i.n}: say why it is not yours.`);
          const old = x.answers.find((o) => o.item_id === i.id && o.person_id === me.id);
          return old && old.mine === mine && old.note === note && (old.by_date ?? "") === by ? [] : [{ i, mine, note, by }];
        });
        if (!got.length) throw new Refused("Nothing has changed yet. Choose an answer on at least one line.");
        await tx(async (db) => {
          const now = await lock(db);
          for (const g of got) await db`insert into fretgone.who_answer (ref, item_id, person_id, mine, note, by_date) values (${ref}, ${g.i.id}, ${me.id}, ${g.mine}, ${g.note}, ${g.by || null}::date)
            on conflict (item_id, person_id) do update set mine=excluded.mine, note=excluded.note, by_date=excluded.by_date, at=now()`;
          // 大家都答完就不等到期：没人认的马上发给所有人。已经发了那一封，就不再单独告诉发起人。
          const moved = await settle(db, ref, new Date(), take);
          if (!moved && !me.starter) {
            const lines = linesOf(items, people, (await answersOf(db, ref)) as Answer[]).filter((l) => got.some((g) => g.i.id === l.id));
            const m = answeredMail(now, starter, me, lines);
            if (!await newsToStarter(db, now, m, me, { people, items }, take)) await queueMail(db, ref, [{ p: starter, m }]);
          }
        });
        await recordStep("who_handles", "answered", ref, me.starter ? "starter" : "party");
        return done("Your answer is on the list. Everyone here can see it.");
      }
      case "add": {
        // 真正该答的人不在场：在场的任何一方都能请进来。
        running();
        const p: Person = { id: newPersonId(), part: must(line(b.part, 80), "Say who they are, such as the owner of the home."), name: line(b.name, 100) || null, email: text(b.email, 254).toLowerCase(), starter: false, created_at: new Date() };
        if (!okEmail(p.email)) throw new Refused("Check the email address.");
        if (people.some((o) => o.email === p.email)) throw new Refused("That person is already on the list.");
        if (await overLimit(sql, `who-to:${p.email}`, 10)) throw new Refused("Please try again tomorrow.");
        await tx(async (db) => {
          const now = await lock(db);
          const [{ n }] = await db<{ n: number }[]>`select count(*)::int as n from fretgone.who_person where ref=${ref} and active`;
          if (n >= MOST) throw new Refused("That is more people than we can add.");
          await db`insert into fretgone.who_person (id, ref, part, name, email, added_by) values (${p.id}, ${ref}, ${p.part}, ${p.name}, ${p.email}, ${me.id})`;
          // 后来的人至少有四天；已经收尾的重新开放四天。
          const soon = new Date(Date.now() + 4 * DAY);
          const due = now.stage === "open" ? now.reply_at : now.follow_at;
          const moved = now.stage === "final" || !due || new Date(due) < soon;
          if (now.stage === "open") { if (moved) now.reply_at = soon; }
          else if (now.stage !== "agreed" && moved) { now.stage = "follow"; now.follow_at = soon; }
          await db`update fretgone.who_case set stage=${now.stage}, reply_at=${now.reply_at}, follow_at=${now.follow_at} where ref=${ref}`;
          const all = [...people, p];
          const until = now.stage === "open" || !now.follow_at ? now : { ...now, reply_at: now.follow_at };
          await queueMail(db, ref, [{ p, m: inviteMail(until, p, all, items, me.starter ? undefined : me) }]);
          if (!me.starter) {
            const m = addedMail({ ...now, moved: moved && now.stage !== "agreed" }, starter, p, me);
            if (!await newsToStarter(db, now, m, me, { people: all, items }, take)) await queueMail(db, ref, [{ p: starter, m }]);
          }
        });
        await recordStep("who_handles", "added", ref, me.starter ? "starter" : "party");
        return done("Their link is on its way.");
      }
      case "contact": {
        // 换邮箱等于换人：旧链接作废。已经答过的不换。
        mineOnly();
        if (c.stage !== "open" && c.stage !== "follow" && c.stage !== "final") throw new Refused("This list is closed.");
        const old = people.find((p) => p.id === text(b.id, 40) && !p.starter);
        const to = text(b.email, 254).toLowerCase();
        if (!old || !okEmail(to)) throw new Refused("Check the email address.");
        if (people.some((p) => p.email === to)) throw new Refused("That address is already on the list.");
        if (x.answers.some((a) => a.person_id === old.id)) throw new Refused("They have already answered.");
        if (await overLimit(sql, `who-to:${to}`, 10)) throw new Refused("Please try again tomorrow.");
        const p: Person = { ...old, id: newPersonId(), email: to };
        await tx(async (db) => {
          const now = await lock(db);
          const [gone] = await db`update fretgone.who_person set active=false where id=${old.id} and active returning id`;
          if (!gone) throw new Refused("Please reload the page and try again.");
          await db`delete from fretgone.who_mail where person_id=${old.id} and status='queued'`;
          await db`insert into fretgone.who_person (id, ref, part, name, email, added_by) select ${p.id}, ref, part, name, ${to}, added_by from fretgone.who_person where id=${old.id}`;
          await db`update fretgone.who_item set suggest=${p.id} where ref=${ref} and suggest=${old.id}`;
          const all = people.map((o) => (o.id === old.id ? p : o));
          await queueMail(db, ref, [{ p, m: inviteMail(now.stage === "open" || !now.follow_at ? now : { ...now, reply_at: now.follow_at }, p, all, items.map((i) => (i.suggest === old.id ? { ...i, suggest: p.id } : i))) }]);
        });
        return done("Changed. The list is on its way there.");
      }
      case "done": {
        running();
        const item = items.find((i) => i.id === text(b.item, 40));
        const taken = item && x.answers.some((a) => a.item_id === item.id && a.mine && a.person_id === me.id);
        if (!item || !(taken || me.starter)) throw new Refused("Only the person who took this line can mark it done.");
        await tx(async (db) => {
          const now = await lock(db);
          const [first] = await db`update fretgone.who_item set done_at=now(), done_by=${me.id} where id=${item.id} and done_at is null returning id`;
          if (!await settle(db, ref, new Date(), take) && first && !me.starter) await replyToStarter(db, now, people, items, me.email, `${label(me)}:\n${item.n}. ${item.text} Done.`, take);
        });
        return done("Marked done.");
      }
      case "undo": {
        // 认的人说办完了、其实没有：发起人可以退回去。
        mineOnly();
        running();
        await sql`update fretgone.who_item set done_at=null, done_by=null where ref=${ref} and id=${text(b.item, 40)}`;
        return done("Back on the list.");
      }
      case "stop": {
        mineOnly();
        await tx(async (db) => {
          const [off] = await db`update fretgone.who_case set stage='cancelled' where ref=${ref} and stage in ('draft', 'open', 'follow', 'final', 'agreed') returning ref`;
          if (!off) throw new Refused("This can no longer be stopped.");
          await db`delete from fretgone.who_mail where ref=${ref} and status='queued'`;
          const got = new Set((await db<{ person_id: string }[]>`select distinct person_id from fretgone.who_mail where ref=${ref} and status in ('sent', 'sending', 'unsure')`).map((r) => r.person_id));
          await queueMail(db, ref, people.filter((p) => !p.starter && got.has(p.id)).map((p) => ({ p, m: stoppedMail(c, p, people) })));
        });
        return done("Stopped.");
      }
      default: throw new Refused("Please try again.");
    }
  });
}
