import "server-only";

import { imageSha256, isAllowedImageMime, readImageDimensions } from "@/lib/fretgone/inspection/image";
import { INSPECTION_LIMITS } from "@/lib/fretgone/inspection/limits";
import { boardMail } from "@/workers/gmail/violation-case.mjs";
import { askDueStep } from "@/workers/gmail/due-step-call.mjs";
import { ownerAnswered } from "@/workers/gmail/violation-step.mjs";
import { evidenceMail } from "@/workers/gmail/urgent-stop-mail.mjs";
import { Refused } from "./actions";
import { type PhotoReading, readingText, readPhoto } from "./photo-check";
import { photoStep } from "./photo-step";
import { type Case, mail, maySee, newId, note, overLimit, patchCase, people, type Person, personOf, today, withDb } from "./store";

// 案子里的照片（2026-12-23）：点开链接就是取景框，按一下就交。原件、指纹、时间、谁交的都存下，谁能看由 maySee 定。
export async function savePhoto(key: string, base64: string, mime: string, words: string) {
  if (!isAllowedImageMime(mime) || !base64 || base64.length > INSPECTION_LIMITS.maxImageBytes * 1.4) throw new Refused("That photo is too large. Take it again.");
  const bytes = Buffer.from(base64, "base64");
  const size = readImageDimensions(bytes, mime);
  if (!size || bytes.length > INSPECTION_LIMITS.maxImageBytes || Math.max(size.width, size.height) > INSPECTION_LIMITS.maxDimension) throw new Refused("That photo could not be read. Take it again.");
  return withDb(async (sql) => {
    const who = await personOf(sql, key);
    if (!who) throw new Refused("This link is not valid.");
    const { me, c } = who;
    if (c.stage === "closed") throw new Refused("This matter is closed.");
    if (await overLimit(sql, `photo:${me.id}`, 30)) throw new Refused("Please try again tomorrow.");
    const purpose = me.role === "owner" ? "fixed" : c.stage === "draft" || ["neighbor", "asker", "witness"].includes(me.role) ? "evidence" : "review";
    const id = newId();
    await sql`insert into fretgone.violation_photo (id, ref, person_id, role, purpose, bytes, mime, sha256, width, height, note)
      values (${id}, ${c.ref}, ${me.id}, ${me.role}, ${purpose}, ${bytes}, ${mime}, ${imageSha256(bytes)}, ${size.width}, ${size.height}, ${words || null})`;
    if (me.role === "owner") await patchCase(sql, c.ref, { fixedPhoto: id, fixedPhotoOn: today() });
    await note(sql, c.ref, "photo", me.role === "owner" ? "Sent a photo of the repair" : me.role === "neighbor" || me.role === "witness" ? "A neighbor sent a photo" : "Added a photo", me.role === "owner", me.id);
    return { id, me, c, bytes, mime };
  });
}

/** 交完以后在后台做：看照片，告诉董事。交的人不用等。 */
export async function afterPhoto(p: { id: string; me: Person; c: Case; bytes: Buffer; mime: string }) {
  // 要交给法院的照片不送去给 AI 看（免费档可能拿去改进产品），只告诉要去法院的那位业主；半小时内只说一次。
  // 开证据册的业主在这里的身份是 asker（personOf），不是 owner。照片记录那一本：通知 AI 接着走一步（不看照片、不发给别人）。
  if (p.me.role === "asker") {
    if (p.c.data.evidenceFor === "record") await photoStep(p.c, p.me.id, p.id).catch((e) => console.warn("photo step failed", e instanceof Error ? e.message.slice(0, 160) : "unknown"));
    return;
  }
  if (p.me.role === "witness") {
    await withDb(async (sql) => {
      const [first] = await sql<{ n: number }[]>`select count(*)::int as n from fretgone.violation_photo where person_id=${p.me.id} and id <> ${p.id} and at > now() - interval '30 minutes'`;
      if (first.n > 0) return;
      for (const a of await people(sql, p.c.ref, "owner")) if (a.email) await mail(a.email, evidenceMail(p.c, a.id, "A neighbor sent a photo", [`${p.me.name || p.me.email || "A neighbor"} sent a photo. It is in your evidence book, with the time and the sender.`]));
    });
    return;
  }
  const before = p.me.role !== "owner" ? null : await withDb(async (sql) => {
    const [b] = await sql<{ bytes: Buffer; mime: string }[]>`select bytes, mime from fretgone.violation_photo where ref=${p.c.ref} and role <> 'owner' and id <> ${p.id} order by shared desc, at desc limit 1`;
    return b ?? null;
  }).catch(() => null);
  const reading: PhotoReading | null = await readPhoto({ rule: p.c.data.rule, observed: p.c.data.observed, photo: p, before, personId: p.me.id });
  // 叫 AI 走的那一步要等它结束，不然后台任务一返回就被掐掉。
  const steps: Promise<unknown>[] = [];
  await withDb(async (sql) => {
    if (reading) await sql`update fretgone.violation_photo set reading=${sql.json(reading as never)} where id=${p.id}`;
    if (p.me.role === "board") return;
    // 一个人连拍几张只告诉董事一次（半小时内）。
    const [first] = await sql<{ n: number }[]>`select count(*)::int as n from fretgone.violation_photo where person_id=${p.me.id} and id <> ${p.id} and at > now() - interval '30 minutes'`;
    if (first.n > 0) return;
    const owner = p.me.role === "owner";
    const skip = owner ? await ownerAnswered(sql, p.c.ref, `photo:${p.id}`, "The owner says it is fixed\n\nThey sent a photo from their page.", (d: { vid: string; id: number }) => { steps.push(askDueStep(d).catch((e) => console.error("Violation reply step not run:", d.id, e instanceof Error ? e.message : "error"))); }).catch(() => null) : null;
    for (const d of await people(sql, p.c.ref, "board")) {
      if (d.id === skip) continue;
      if (d.email) await mail(d.email, boardMail(p.c, d.id, owner ? "The owner says it is fixed" : "A neighbor sent a photo", [owner ? "They sent a photo from their page." : "It is on your page. Only the board can see who sent it.", "", readingText(reading), ...(owner ? ["", "Look at it, then close the matter or tell them what is still missing."] : [])]));
    }
  });
  await Promise.all(steps);
}

export async function openPhoto(key: string, id: string) {
  return withDb(async (sql) => {
    const who = await personOf(sql, key);
    if (!who) return null;
    const [p] = await sql<{ bytes: Buffer; mime: string; person_id: string; role: string; shared: boolean }[]>`select bytes, mime, person_id, role, shared from fretgone.violation_photo where id=${id} and ref=${who.c.ref}`;
    return p && maySee(who.me, p) ? p : null;
  });
}
