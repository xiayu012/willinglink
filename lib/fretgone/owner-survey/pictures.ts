import "server-only";

import { Refused } from "@/lib/fretgone/assessment/actions";
import { isAllowedImageMime, readImageDimensions } from "@/lib/fretgone/inspection/image";
import { newId, type Sql, withDb } from "@/lib/fretgone/violation/store";
import { personFromKey } from "@/workers/gmail/violation-link.mjs";

// 征询选项的图（2026-12-23）。浏览器先缩小再传（app/owner-survey/shrink.ts），六张和表单一起一次交完，正好在网页一次能收的大小以内。
// 只有这份征询名单上的人能看；业主要等发出以后。
const MAX = 600 * 1024;
export type NewPicture = { id: string; bytes: Buffer; mime: string };

/** 一张新图；没放图返回 null。 */
export function readPicture(raw: unknown): NewPicture | null {
  if (!raw || typeof raw !== "object") return null;
  const { data, mime } = raw as { data?: unknown; mime?: unknown };
  const bad = () => new Refused("One of the pictures could not be read. Add it again.");
  if (typeof data !== "string" || typeof mime !== "string" || !isAllowedImageMime(mime) || !data || data.length > MAX * 1.4) throw bad();
  const bytes = Buffer.from(data, "base64");
  const size = readImageDimensions(bytes, mime);
  if (!size || bytes.length > MAX || Math.max(size.width, size.height) > 4000) throw bad();
  return { id: newId(), bytes, mime };
}

/** 存新图，删掉草稿里不再用的。 */
export async function savePictures(db: Sql, ref: string, c: { options: { pic?: string }[]; pictures: NewPicture[] }) {
  const used = c.options.flatMap((o) => o.pic ?? []);
  await db`delete from fretgone.owner_survey_picture where ref=${ref} and not (id = any(${used}))`;
  for (const p of c.pictures) if (used.includes(p.id)) await db`insert into fretgone.owner_survey_picture (id, ref, bytes, mime) values (${p.id}, ${ref}, ${p.bytes}, ${p.mime})`;
}

export const pictureUrl = (key: string, id: string) => `/api/fretgone/owner-survey/picture?key=${encodeURIComponent(key)}&id=${encodeURIComponent(id)}`;

export async function openPicture(key: string, id: string) {
  const me = personFromKey(key, "survey");
  if (!me) return null;
  return withDb(async (sql) => {
    const [p] = await sql<{ bytes: Buffer; mime: string }[]>`select p.bytes, p.mime from fretgone.owner_survey_picture p
      join fretgone.owner_survey s on s.ref=p.ref join fretgone.owner_survey_person w on w.ref=p.ref
      where p.id=${id} and w.id=${me} and w.active and (s.stage <> 'draft' or w.starter)`;
    return p ?? null;
  });
}
