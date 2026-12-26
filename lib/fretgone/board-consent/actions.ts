import "server-only";

import { newMeetingLink } from "@/lib/fretgone/board-meeting/meeting-link";
import { formatWhen, votingState } from "@/lib/fretgone/board-meeting/rules";
import { recordStep } from "@/lib/fretgone/funnel";
import { emails, must, okEmail, Refused, text } from "@/lib/fretgone/violation/actions";
import { mail, newId, overLimit, type Sql, withDb } from "@/lib/fretgone/violation/store";
import { askMail, settle, startMail, tellDirectorAnswer } from "@/workers/gmail/board-consent.mjs";
import { bindStarter } from "@/workers/gmail/starter-talk.mjs";
import { CONSENT, consentRule, KINDS, mustMeet, noticeDays } from "@/workers/gmail/board-consent-states.mjs";
import { newCaseRef, newPersonId, personFromKey } from "@/workers/gmail/violation-link.mjs";

// 董事书面同意每一步的动作（2026-12-23）。流程和规矩见 workers/gmail/board-consent.mjs 开头。
export type Row = { ref: string; state: string; kind: "hoa" | "condo"; hoa_name: string; bylaws_allow: boolean; stage: "draft" | "signing" | "meeting" | "done" | "cancelled"; sign_by: Date; sign_by_text: string; meet_at: Date; tz: string; when_text: string; meet_url: string | null; phone: string | null; sent_at: Date | null; test: boolean };
export type Director = { id: string; email: string; name: string | null; starter: boolean };
export type Item = { id: string; n: number; kind: string; text: string; status: "open" | "signed" | "meeting" | "approved" | "rejected"; why: string | null; decided_at: Date | null };
type Body = Record<string, unknown>;

const DAY = 864e5;
const send = async (to: string, m: { subject: string; body: string }) => { if (await mail(to, m) === "failed") throw new Error("mail failed"); };

export async function load(sql: Sql, key: string): Promise<{ c: Row; me: Director; people: Director[]; items: Item[] } | null> {
  const id = personFromKey(key, "consent");
  if (!id) return null;
  const [who] = await sql<{ ref: string }[]>`select ref from fretgone.board_consent_person where id=${id} and active`;
  if (!who) return null;
  const [c] = await sql<Row[]>`select * from fretgone.board_consent where ref=${who.ref}`;
  const people = await sql<Director[]>`select id, email, name, starter from fretgone.board_consent_person where ref=${who.ref} and active order by created_at, id`;
  const items = await sql<Item[]>`select id, n, kind, text, status, why, decided_at from fretgone.board_consent_item where ref=${who.ref} order by n`;
  const me = people.find((p) => p.id === id);
  return c && me ? { c, me, people, items } : null;
}

/** 会议那天至少要留多少天：通知期加 4 天签字时间；没有一项能签的，只留通知期。 */
export function leadDays(rule: ReturnType<typeof consentRule>, kinds: string[]) {
  return noticeDays(rule, kinds) + (kinds.some((k) => !mustMeet(rule, k)) ? 4 : 1);
}

/** 发起董事填好：只给他自己发一封信，别的董事都还没被联系。 */
export async function startConsent(b: Body, ip: string, team: boolean) {
  const state = text(b.state, 40);
  if (!(state in CONSENT)) throw new Refused("Choose your state first.");
  const kind = b.kind === "condo" ? "condo" : "hoa";
  const hoa = must(text(b.hoaName, 200), "Write the association’s name.");
  const name = must(text(b.name, 100), "Write your name.");
  const mine = text(b.email, 254).toLowerCase();
  if (!okEmail(mine)) throw new Refused("Check your email address.");
  const others = emails(b.directors).filter((e) => e !== mine);
  if (others.length > 14 || !others.every(okEmail)) throw new Refused("Check the other directors’ email addresses.");
  if (!others.length) throw new Refused("Enter the other directors’ email addresses. If you are the only director, you can decide and sign on your own.");
  const items = (Array.isArray(b.items) ? b.items : []).slice(0, 10).map((x) => ({ kind: text((x as Body)?.kind, 20), text: text((x as Body)?.text, 1000).replace(/\s+/g, " ") })).filter((x) => x.text);
  if (!items.length) throw new Refused("Write at least one item to decide.");
  if (!items.every((x) => x.kind in KINDS)) throw new Refused("Say what kind of decision each item is.");
  const rule = consentRule(state, kind, b.bylawsAllow === true);
  const tz = text(b.tz, 60) || "America/Los_Angeles";
  try { new Intl.DateTimeFormat("en-US", { timeZone: tz }); } catch { throw new Refused("Unknown time zone."); }
  const at = new Date(text(b.meetAt, 40));
  if (Number.isNaN(at.getTime())) throw new Refused("Pick a meeting time.");
  const kinds = items.map((x) => x.kind);
  const lead = leadDays(rule, kinds);
  if (at.getTime() < Date.now() + lead * DAY) throw new Refused(`Pick a meeting time at least ${lead} days from now, so everyone gets proper notice.`);
  if (at.getTime() > Date.now() + 60 * DAY) throw new Refused("Pick a meeting time within the next 60 days.");
  const ref = newCaseRef();
  const first = { id: newPersonId(), email: mine, name, starter: true };
  await withDb(async (sql) => {
    if (await overLimit(sql, `consent-ip:${ip}`, team ? 50 : 5) || await overLimit(sql, `consent-from:${mine}`, team ? 50 : 5)) throw new Refused("Please try again tomorrow.");
    await sql.begin(async (tx) => {
      const db = tx as unknown as Sql;
      const by = signBy(at, noticeDays(rule, kinds), tz);
      await db`insert into fretgone.board_consent (ref, state, kind, hoa_name, bylaws_allow, sign_by, sign_by_text, meet_at, tz, when_text, test)
        values (${ref}, ${state}, ${kind}, ${hoa}, ${b.bylawsAllow === true}, ${by}, ${formatWhen(by, tz)}, ${at}, ${tz}, ${formatWhen(at, tz)}, ${team || b.test === true})`;
      await db`insert into fretgone.board_consent_person (id, ref, email, name, starter) values (${first.id}, ${ref}, ${mine}, ${name}, true)`;
      for (const e of others) await db`insert into fretgone.board_consent_person (id, ref, email) values (${newPersonId()}, ${ref}, ${e})`;
      for (const [i, x] of items.entries()) await db`insert into fretgone.board_consent_item (id, ref, n, kind, text) values (${newId()}, ${ref}, ${i + 1}, ${x.kind}, ${x.text})`;
    });
  });
  if (await mail(mine, startMail({ ref }, first)) === "failed") {
    await withDb((sql) => sql`delete from fretgone.board_consent where ref=${ref} and stage='draft'`).catch(() => {});
    throw new Refused("We could not send the email. Check your address and try again.");
  }
  await recordStep("board_consent", "started", ref, state);
}

/** 签字截止：七天，或会议通知期开始之前，取早的；落在当地晚上九点，好记。 */
function signBy(meetAt: Date, notice: number, tz: string) {
  const hour = new Intl.DateTimeFormat("en-US", { hour: "numeric", hourCycle: "h23", timeZone: tz });
  let at = Math.floor(Math.min(Date.now() + 7 * DAY, meetAt.getTime() - (notice + 0.5) * DAY) / 36e5) * 36e5;
  for (let i = 0; i < 24 && hour.format(at) !== "21"; i++) at -= 36e5;
  return new Date(at);
}

const ip4 = (s: string) => s.slice(0, 60);

export type Due = { vid: string; id: number };

export async function act(key: string, b: Body, ip: string, talk: { vid?: string | null; step?: (due: Due) => void } = {}) {
  return withDb(async (sql) => {
    const x = await load(sql, key);
    if (!x) throw new Refused("This link does not open anything. Check that you copied all of it.");
    const { c, me, people, items } = x;
    const rule = consentRule(c.state, c.kind, c.bylaws_allow);
    const answers = (b.answers && typeof b.answers === "object" ? b.answers : {}) as Body;
    const signed = () => must(text(b.name, 100), "Type your name to sign.");
    const keep = async (list: Item[], phase: "sign" | "vote", allowed: string[], name: string) => {
      const picked = list.map((i) => ({ i, a: text(answers[i.id], 10) }));
      if (!picked.length) throw new Refused("There is nothing left to answer here.");
      if (!picked.every((p) => allowed.includes(p.a))) throw new Refused("Choose an answer for each item.");
      const want = phase === "sign" ? "open" : "meeting";
      for (const { i, a } of picked) {
        await sql`insert into fretgone.board_consent_answer (item_id, person_id, phase, answer, signed_name, ip)
          select ${i.id}, ${me.id}, ${phase}, ${a}, ${name}, ${ip4(ip)} from fretgone.board_consent_item where id=${i.id} and status=${want}
          on conflict (item_id, person_id, phase) do update set answer=excluded.answer, signed_name=excluded.signed_name, ip=excluded.ip, at=now()`;
      }
      await sql`update fretgone.board_consent_person set name=${name} where id=${me.id}`;
    };
    const signable = items.filter((i) => i.status === "open" && !mustMeet(rule, i.kind));
    const { step } = talk;
    // 还没到齐的，这一位的回答接回发起人的对话；到齐了由 settle 接结果。
    const answered = async () => {
      await settle({ db: sql, send, ref: c.ref, step });
      const [still] = await sql<Row[]>`select * from fretgone.board_consent where ref=${c.ref}`;
      if (still?.stage === c.stage) await tellDirectorAnswer({ db: sql, ref: c.ref, personId: me.id, step }).catch((e: Error) => console.warn("consent talk step failed", e.message));
    };

    switch (String(b.action)) {
      case "send": {
        if (!me.starter || c.stage !== "draft") throw new Refused("This has already been sent.");
        const name = signed();
        const kinds = items.map((i) => i.kind);
        const notice = noticeDays(rule, kinds);
        const by = signBy(new Date(c.meet_at), notice, c.tz);
        if (new Date(c.meet_at).getTime() < Date.now() + notice * DAY || (signable.length && by.getTime() < Date.now() + 2 * DAY)) throw new Refused("The meeting time is now too close for proper notice. Please start again with a later time.");
        // 会议室现在就开好：到期自动转会议时，收信程序不用再去要链接。业主也会进来，所以不用董事会常用那间。
        const room = await newMeetingLink();
        const [claimed] = await sql<Row[]>`update fretgone.board_consent set stage='signing', sent_at=now(), sign_by=${by}, sign_by_text=${formatWhen(by, c.tz)}, meet_url=${room.url}, phone=${room.phone ?? null} where ref=${c.ref} and stage='draft' returning *`;
        if (!claimed) throw new Refused("This has already been sent.");
        await bindStarter(sql, c.ref, talk.vid, me.email);
        for (const i of items) { const why = mustMeet(rule, i.kind); if (why) await sql`update fretgone.board_consent_item set status='meeting', why=${why}, decided_at=now() where id=${i.id}`; }
        if (signable.length) {
          try { await keep(signable, "sign", ["yes"], name); } catch (e) { await sql`update fretgone.board_consent set stage='draft', sent_at=null where ref=${c.ref}`; throw e; }
          const failed: string[] = [];
          for (const p of people) if (!p.starter) await send(p.email, askMail(claimed, p, signable, { ...me, name }, rule)).catch(() => failed.push(p.email));
          await recordStep("board_consent", "sent", c.ref, c.state);
          if (failed.length) return { said: `Sent, but we could not reach ${failed.join(", ")}. Replace that address below.` };
        }
        await settle({ db: sql, send, ref: c.ref, step });
        return { said: signable.length ? "Signed and sent to the other directors." : "The meeting notice is on its way to every director." };
      }
      case "sign":
        if (c.stage !== "signing" || new Date(c.sign_by) <= new Date()) throw new Refused("The time to answer has ended.");
        await keep(signable, "sign", rule.mode === "notice" || rule.mode === "respond" ? ["yes", "no", "meet"] : ["yes", "no"], signed());
        await recordStep("board_consent", "answered", c.ref, c.state);
        await answered();
        return { said: "Your answer is signed." };
      case "vote":
        if (c.stage !== "meeting" || votingState(new Date(c.meet_at)) !== "open") throw new Refused("Voting opens ten minutes before the meeting and closes three hours after it starts.");
        await keep(items.filter((i) => i.status === "meeting"), "vote", ["yes", "no", "abstain"], signed());
        await answered();
        return { said: "Your vote is in." };
      case "replace": {
        // 发错人或退信：换地址等于换人，旧链接作废。只在还没签完、那位也没签过时能换。
        if (!me.starter || !["draft", "signing"].includes(c.stage)) throw new Refused("Directors can no longer be changed here.");
        const old = people.find((p) => p.id === text(b.id, 40) && !p.starter);
        const to = text(b.email, 254).toLowerCase();
        if (!old || !okEmail(to) || people.some((p) => p.email === to)) throw new Refused("Check the new email address.");
        const [has] = await sql`select 1 from fretgone.board_consent_answer where person_id=${old.id} limit 1`;
        if (has) throw new Refused("That director has already signed.");
        const p = { id: newPersonId(), email: to, name: null, starter: false };
        await sql.begin(async (tx) => {
          const db = tx as unknown as Sql;
          await db`update fretgone.board_consent_person set active=false where id=${old.id}`;
          await db`insert into fretgone.board_consent_person (id, ref, email) values (${p.id}, ${c.ref}, ${to})`;
        });
        if (c.stage === "signing" && signable.length) await send(to, askMail(c, p, signable, me, rule)).catch(() => { throw new Refused("We could not reach that address either."); });
        return { said: "Changed." };
      }
      case "cancel": {
        if (!me.starter) throw new Refused("Only the director who started this can stop it.");
        const [off] = await sql`update fretgone.board_consent set stage='cancelled', closed_at=now() where ref=${c.ref} and stage in ('draft','signing','meeting') and (stage <> 'meeting' or meet_at > now()) returning ref`;
        if (!off) throw new Refused("This can no longer be stopped.");
        if (c.stage !== "draft") for (const p of people) if (!p.starter) await mail(p.email, { subject: `Withdrawn: items from the board of ${c.hoa_name} [FG-BC-${c.ref}]`, body: [`${me.name || me.email} has withdrawn ${c.stage === "meeting" ? `the meeting set for ${c.when_text}` : "the items sent for signature"}. There is nothing more for you to do.`, ...(items.some((i) => i.status === "signed") ? ["", "What every required director already signed stays decided."] : [])].join("\n") });
        return { said: "Stopped." };
      }
      default: throw new Refused("Please try again.");
    }
  });
}
