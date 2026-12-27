import "server-only";

import { queueDue, RECORD_ABOUT, testLetter, trialState } from "@/lib/fretgone/brain/due-step";
import { askDueStep } from "@/workers/gmail/due-step-call.mjs";
import { noteEvent } from "@/workers/gmail/note-event.mjs";
import { mailDeps, photoMail } from "./photo-mail";
import { photoTag } from "./photo-look";
import { type Case, photosOf, withDb } from "./store";

// 照片记录添了照片：记一条事件，让 AI 在开这本记录的那段网页对话里走一步，把记录接进它写过的信（走到期那一步同一条路）。
// 邮件开的记录没有浏览器号，走 photo-mail.ts。网页开的只接得上开记录时那个浏览器的对话；服务器上没有这段对话的底稿就不叫模型。对话里没写过信，原信的位置放记录是关于什么的。连拍几张半小时只走一次。

const textOf = (content: unknown) => Array.isArray(content) ? content.map((p) => (p as { text?: string }).text ?? "").join("") : String(content ?? "");

/** 对话里最近那封 AI 写的信。 */
export function letterIn(state: unknown) {
  const messages = (state as { messages?: { role: string; content?: unknown }[] } | undefined)?.messages ?? [];
  return testLetter(undefined, messages.filter((m) => m.role === "assistant").map((m) => textOf(m.content)).reverse());
}

const stamp = (d: Date) => new Date(d).toLocaleString("en-US", { dateStyle: "medium", timeStyle: "short", timeZone: "America/Los_Angeles" });
/** 照片记录写成几行：时间，有说明就接说明。 */
export const recordLines = (photos: { at: Date | string; note?: string | null }[]) =>
  photos.map((p, i) => `${i + 1}. ${stamp(new Date(p.at))}${p.note ? ` — ${p.note}` : ""}`).join("\n");

/** 照片通知里“记录”那一段：认照片的那一行、他给的规则原文放前面（后面太长会截掉），再是逐张的时间。 */
export const recordText = (c: { ref: string; data: { rule?: string } }, photos: Parameters<typeof recordLines>[0]) =>
  [photoTag(c.ref), c.data.rule && `The rule they gave: ${c.data.rule}`, recordLines(photos)].filter(Boolean).join("\n");

/** 这一张是不是这半小时里的头一张（不是的话，前面那张走过了）。 */
export const firstOfRun = (photos: { id: string; at: Date | string }[], photoId: string, now = Date.now()) =>
  !photos.some((p) => p.id !== photoId && now - new Date(p.at).getTime() < 30 * 60_000);

/** 接回对话时原信的位置放什么；没有底稿回 undefined。 */
export const carried = (state: unknown, about: string) => (state ? letterIn(state) || `${RECORD_ABOUT} ${about}` : undefined);

export async function photoStep(c: Case, personId: string, photoId: string) {
  const vid = c.data.vid;
  const photos = await withDb(async (sql) => (await photosOf(sql, c.ref)).filter((p) => p.person_id === personId));
  // 半小时里前面已经拍过的，那一张走过了。
  if (!firstOfRun(photos, photoId)) return;
  if (!vid) {
    if (await photoMail(c, personId, recordText(c, photos), mailDeps)) await withDb((sql) => noteEvent(sql, "photos_added", c.ref, { photos: photos.length }, "email"));
    return;
  }
  const key = `web:${vid}`;
  await withDb((sql) => noteEvent(sql, "photos_added", c.ref, { photos: photos.length }, key));
  const letter = carried(await trialState(key, ""), c.data.observed);
  if (!letter) return;
  const id = await queueDue(key, { case: c.ref, letter, photos: recordText(c, photos) });
  if (id) await askDueStep({ vid, id });
}
