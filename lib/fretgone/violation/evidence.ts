import "server-only";

import { recordStep } from "@/lib/fretgone/funnel";
import { mailbox } from "@/lib/fretgone/settlement/store";
import { evidenceMail, evidenceStartMail, witnessMail } from "@/workers/gmail/urgent-stop-mail.mjs";
import { harassmentStartMail, harassmentWitnessMail } from "@/workers/gmail/harassment-mail.mjs";
import { photoLogStartMail } from "@/workers/gmail/photo-log-mail.mjs";
import { MEETING_STATES } from "@/workers/gmail/special-meeting-states.mjs";
import { newCaseRef } from "@/workers/gmail/violation-link.mjs";
import { Refused } from "./actions";
import { addPerson, type Case, eventsOf, mail, note, overLimit, patchCase, people, type Person, personOf, photosOf, type Sql, today, withDb } from "./store";

// 请法院叫停工程的证据册（2026-12-23）：用违规案现成的私人链接、取景框和照片指纹，不另造一套。
// 先只给业主自己发信；他在自己的页面上点了，邻居才会收到。邻居写的话归邻居本人，业主改不了，只能整份用或不用。
// 2026-12-24：停车、噪音、罚款这些只想攒带时间的照片的业主也用这一本（evidenceFor: record）：不请邻居、不提法院，照片可存下附进他自己的信。
// 同一本也给申请禁止骚扰令的人用（evidenceFor: harassment）：措辞换成警察和法院，不写对方名字，照片能加说明（在哪、几点、写了什么）。
const EMAIL = /^[^\s<>@,;]+@[^\s<>@,;]+\.[^\s<>@,;]+$/;
type Body = Record<string, unknown>;
const text = (v: unknown, max: number) => (typeof v === "string" ? v.replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g, "").trim().slice(0, max) : "");
const okEmail = (e: string) => EMAIL.test(e) && e.length <= 254 && e !== mailbox.toLowerCase();
const stamp = (d: Date) => new Date(d).toLocaleString("en-US", { dateStyle: "medium", timeStyle: "short", timeZone: "America/Los_Angeles" });

export async function startEvidence(body: Body, ip: string, team: boolean, vid: string | null = null) {
  const a = (body.answers && typeof body.answers === "object" ? body.answers : {}) as Body;
  const state = text(a.state, 40);
  if (!(MEETING_STATES as readonly string[]).includes(state)) throw new Refused("Choose your state first.");
  const harass = body.kind === "harassment";
  const record = body.kind === "record";
  const act = harass ? text(body.about, 200) : text(a.act, 600);
  if (!act) throw new Refused(record ? "Write what the photos are about." : harass ? "Write what your neighbors should see as the subject." : "Write above what is about to be done.");
  // 对方的名字不进发给邻居的信：先拦下来，让他改一句中性的。
  const words = (x: string) => x.toLowerCase().split(/[^\p{L}\p{N}]+/u).filter((w) => w.length > 2);
  const other = new Set(words(text(a.other, 100)));
  if (harass && words(act).some((w) => other.has(w))) throw new Refused("Leave the other person's name out of the line your neighbors will see.");
  const name = text(body.name, 100) || text(a.name, 100);
  if (!name) throw new Refused(record ? "Enter your name." : "Enter your name, so your neighbors know who is asking.");
  const email = text(body.email, 254).toLowerCase();
  if (!okEmail(email)) throw new Refused("Check your email address.");
  const ref = newCaseRef();
  const data = { rule: record ? text(a.rule, 600) : "", section: "", observed: act, observedOn: "", unit: text(a.home, 200), name, role: "", evidence: true, ...(harass ? { evidenceFor: "harassment" } : record ? { evidenceFor: "record", ...(vid ? { vid } : {}) } : {}) };
  const hoa = text(a.hoaName, 200) || null;
  const id = await withDb(async (sql) => {
    if (await overLimit(sql, `ip:${ip}`, team ? 50 : 5) || await overLimit(sql, `from:${email}`, team ? 50 : 5)) throw new Refused("Please try again tomorrow.");
    return sql.begin(async (tx) => {
      const db = tx as unknown as Sql;
      await db`insert into fretgone.violation_case (ref, state, kind, hoa_name, data, stage, test) values (${ref}, ${state}, 'hoa', ${hoa}, ${db.json(data)}, 'evidence', ${team || body.test === true})`;
      return addPerson(db, ref, "owner", name, email);
    });
  });
  if ((await mail(email, (record ? photoLogStartMail : harass ? harassmentStartMail : evidenceStartMail)({ ref, data, hoa_name: hoa }, id))) === "failed") {
    await withDb((sql) => sql`delete from fretgone.violation_case where ref=${ref} and stage='evidence'`).catch(() => {});
    throw new Refused("We could not send the email. Check your address and try again.");
  }
  await recordStep(record ? "photo_log" : harass ? "harassment_order" : "urgent_stop", "evidence_started", ref, state);
}

/** 照片的说明只有拍的人能写能改；写在照片旁边，不改照片本身。 */
async function caption(sql: Sql, c: Case, me: Person, b: Body) {
  if (c.stage === "closed") throw new Refused("This matter is closed.");
  const [p] = await sql`update fretgone.violation_photo set note=${text(b.text, 500) || null} where id=${text(b.id, 40)} and ref=${c.ref} and person_id=${me.id} returning id`;
  if (!p) throw new Refused("That photo is not yours to describe.");
  return {};
}

/** 业主：请邻居、给照片写说明、挑照片给邻居看、结案。 */
export async function askerAct(sql: Sql, c: Case, me: Person, b: Body) {
  if (b.action === "close") {
    await patchCase(sql, c.ref, {}, { stage: "closed" });
    await note(sql, c.ref, "closed", "Closed", false, me.id);
    return {};
  }
  if (b.action === "caption") return caption(sql, c, me, b);
  if (b.action === "share") {
    if (c.stage === "closed") throw new Refused("This matter is closed.");
    const [p] = await sql`update fretgone.violation_photo set shared=${b.shared === "yes"} where id=${text(b.id, 40)} and ref=${c.ref} and person_id=${me.id} returning id`;
    if (!p) throw new Refused("You can only show neighbors your own photos.");
    return {};
  }
  if (b.action !== "witnesses" || c.data.evidenceFor === "record") throw new Refused("Unknown action.");
  if (c.stage === "closed") throw new Refused("This matter is closed.");
  const list = [...new Set(text(b.emails, 3000).split(/[\s,;]+/).map((x) => x.toLowerCase()).filter(Boolean))];
  if (!list.length || list.length > 10 || !list.every(okEmail)) throw new Refused("Enter up to 10 email addresses.");
  const known = new Set((await people(sql, c.ref)).map((p) => p.email));
  const fresh = list.filter((e) => !known.has(e));
  if (!fresh.length) throw new Refused("They already have a link.");
  if (known.size + fresh.length > 31) throw new Refused("That is the most neighbors we can ask.");
  if (await overLimit(sql, `neighbors:${c.ref}`, 5)) throw new Refused("Please try again tomorrow.");
  let sent = 0;
  for (const e of fresh) {
    const id = await addPerson(sql, c.ref, "neighbor", null, e);
    if ((await mail(e, (c.data.evidenceFor === "harassment" ? harassmentWitnessMail : witnessMail)(c, id, me.name || "A neighbor"))) !== "failed") sent++;
  }
  await note(sql, c.ref, "asked", `${sent} neighbor${sent === 1 ? "" : "s"} asked`, false, me.id);
  return {};
}

/** 邻居：用自己的话写看到了什么；可以改，留最后一次。 */
export async function witnessAct(sql: Sql, c: Case, me: Person, b: Body) {
  if (c.stage === "closed") throw new Refused("This matter is closed.");
  if (b.action === "caption") return caption(sql, c, me, b);
  if (b.action !== "saw") throw new Refused("Unknown action.");
  const name = text(b.name, 100);
  const words = text(b.text, 5000);
  if (!name) throw new Refused("Enter your full name.");
  if (!words) throw new Refused("Write what you saw.");
  const [had] = await sql`select 1 from fretgone.violation_event where ref=${c.ref} and person_id=${me.id} and kind='saw' limit 1`;
  await sql`update fretgone.violation_person set name=${name} where id=${me.id}`;
  await note(sql, c.ref, "saw", words, false, me.id);
  if (!had) for (const p of await people(sql, c.ref, "owner")) if (p.email) await mail(p.email, evidenceMail(c, p.id, "A neighbor wrote what they saw", [`${name} wrote what they saw. It is in your evidence book, ready to print for their signature.`]));
  return {};
}

export async function loadEvidence(key: string) {
  return withDb(async (sql) => {
    const who = await personOf(sql, key);
    if (!who || (who.me.role !== "asker" && who.me.role !== "witness")) return null;
    const { me, c } = who;
    const mine = me.role === "witness";
    const everyone = await people(sql, c.ref);
    const events = await eventsOf(sql, c.ref);
    const photos = await photosOf(sql, c.ref);
    const nameOf = (id: string) => { const p = everyone.find((x) => x.id === id); return p?.name || p?.email || "A neighbor"; };
    const said = new Map(events.filter((e) => e.kind === "saw" && e.person_id && (!mine || e.person_id === me.id)).map((e) => [e.person_id as string, e]));
    return {
      role: me.role as "asker" | "witness", harass: c.data.evidenceFor === "harassment", record: c.data.evidenceFor === "record", closed: c.stage === "closed", today: today(), state: c.state,
      hoa: c.hoa_name || "the association", about: c.data.observed, asker: c.data.name, myName: me.name ?? "",
      myWords: mine ? said.get(me.id)?.text ?? "" : "",
      asked: mine ? [] : everyone.filter((p) => p.role === "neighbor").map((p) => ({ who: p.name || p.email || "", answered: said.has(p.id) || photos.some((x) => x.person_id === p.id) })),
      // 陈述在前、照片在后，编号固定按时间排，后来的只往后加。
      statements: mine ? [] : [...said].map(([id, e]) => ({ who: nameOf(id), on: stamp(e.at), text: e.text })),
      photos: photos.filter((p) => !mine || p.person_id === me.id || p.shared).map((p) => ({ id: p.id, own: p.person_id === me.id, shared: p.shared, note: p.note ?? "", by: p.person_id === me.id ? me.name || "You" : nameOf(p.person_id), on: stamp(p.at), sha256: p.sha256 })),
    };
  });
}
export type EvidenceView = NonNullable<Awaited<ReturnType<typeof loadEvidence>>>;
