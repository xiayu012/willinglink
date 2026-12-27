// 第三只手：为一件事开一份带日期的照片记录（jimmy 2026-12-27：把一页页功能融成几只手，AI 自己拿起来用）。
// 底下是现成的证据册（lib/fretgone/violation/evidence.ts，kind: record）：私人链接、取景框、文件指纹；旧页面 /photo-log 和已有的记录都留着。
// 只给本人自己发一封带拍照链接的信，不联系别人，所以不用等他点头。链接只进他的邮箱：聊天里填了别人地址的人拿不到。
// 网页对话开的记录记下浏览器号：添了照片由现成的 photo-step.ts 接回这段对话（写过信没写过都接）。
// 邮件渠道开的走 photo-mail.ts：接着那条往来的卷宗做，回话寄到他邮箱。
import { MEETING_STATES } from "@/workers/gmail/special-meeting-states.mjs";

export const name = "photo_record";
/** jimmy 2026-12-27 看过并同意的原句。 */
export const description = "Keep a dated photo record for this matter. Say what to photograph and how often. This person adds photos from their phone, each saved with its time, and the record comes back to this matter.";
export const parameters = {
  type: "object",
  properties: { about: { type: "string" }, rule: { type: "string", description: "The rule they were told, in its own words, if they gave it." }, state: { type: "string" }, association: { type: "string" }, home: { type: "string" }, their_name: { type: "string" }, their_email: { type: "string" } },
  required: ["about"],
} as const;

export type Ctx = { key: string; said: string; ip: string; team: boolean };
export type Args = { about?: unknown; rule?: unknown; state?: unknown; association?: unknown; home?: unknown; their_name?: unknown; their_email?: unknown };
export type Deps = {
  /** 这个邮箱为同一件事开过、还开着的记录有没有。 */
  isOpen: (email: string, about: string) => Promise<boolean>;
  /** 开一本并发信。填得不对时抛出说得明白的话。 */
  start: (body: Record<string, unknown>, ip: string, team: boolean, vid: string | null) => Promise<void>;
};

const line = (v: unknown, most: number) => String(v ?? "").replace(/\s+/g, " ").trim().slice(0, most);
const MAIL = /[\w.+%-]+@[\w-]+(?:\.[\w-]+)+/g;

export async function photoRecord(args: Args, ctx: Ctx, deps: Deps): Promise<Record<string, unknown>> {
  const about = line(args.about, 600), said = line(args.state, 40), person = line(args.their_name, 100), email = line(args.their_email, 254).toLowerCase();
  const state = (MEETING_STATES as readonly string[]).find((s) => s.toLowerCase() === said.toLowerCase());
  const missing = [!about && "about", !state && "state", !person && "their_name", !email && "their_email"].filter(Boolean);
  if (missing.length) return { sent: false, missing };
  // 这一行会印在记录上、给别人看。
  const blank = /\[[^\]\n]{1,60}\]/.exec(about)?.[0];
  if (blank) return { sent: false, error: `about still has a blank: ${blank}` };
  const by = ctx.key.startsWith("email:") ? ctx.key.slice(6) : "";
  const heard = new Set((`${ctx.said} ${by}`.match(MAIL) ?? []).map((x) => x.toLowerCase()));
  if (!heard.has(email)) return { sent: false, error: `they never gave this address: ${email}` };
  const vid = ctx.key.startsWith("web:") ? ctx.key.slice(4) : null;
  try {
    // 同一件事开过了就不再开第二本、不再发信。
    if (await deps.isOpen(email, about)) return { sent: false, already_open: true, sent_to: email };
    await deps.start({ kind: "record", answers: { state, act: about, rule: line(args.rule, 600), hoaName: line(args.association, 200), home: line(args.home, 200) }, name: person, email }, ctx.ip, ctx.team, vid);
  } catch (e) {
    return { sent: false, error: e instanceof Error && e.name !== "PostgresError" ? e.message.slice(0, 200) : "could not save it just now" };
  }
  return { sent: true, sent_to: email, camera_link: "in that email", others_contacted: 0 };
}

export const run = (args: Args, ctx: Ctx) =>
  photoRecord(args, ctx, {
    isOpen: async (email, about) => {
      const { withDb } = await import("@/lib/fretgone/violation/store");
      return withDb(async (sql) => (await sql`select 1 from fretgone.violation_case c join fretgone.violation_person p on p.ref = c.ref and p.role = 'owner' and p.active
        where c.stage = 'evidence' and c.data->>'evidenceFor' = 'record' and c.data->>'observed' = ${about} and p.email = ${email} and c.created_at > now() - interval '30 days' limit 1`).length > 0);
    },
    start: async (body, ip, team, vid) => {
      const { startEvidence } = await import("@/lib/fretgone/violation/evidence");
      await startEvidence(body, ip, team, vid);
    },
  });
