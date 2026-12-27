import { signWho } from "@/workers/gmail/who.mjs";

// 照片记录添了照片，那一回合的 AI 看得到照片本身（jimmy 2026-12-27：对照规则看照片，好代替 /inspection）。
// 照片通知里带一行带签名的编号，卷宗那一步认出来就把最近三张一起递给模型。签名是为了别人没法打一个案号把别人的照片调出来。
// 只给业主自己攒的记录（evidenceFor: record）：要交给法院的那两本不送去给模型。

const TAG = /^Photos on file: ([a-f0-9]{10})\.([a-f0-9]{24})$/m;
/** 递给模型的那句话。人脸不描述。 */
export const LOOK = "Their latest photos are attached, newest first. Compare what they show with the rule in their own words, and say what a photo cannot show. If people appear in them, describe only the home and grounds.";

export const photoTag = (ref: string, secret?: string) => {
  const sig = signWho(`photos:${ref}`, secret);
  return sig ? `Photos on file: ${ref}.${sig}` : "";
};
export function taggedRef(came: string, secret?: string) {
  const got = TAG.exec(came);
  return got && photoTag(got[1], secret) === got[0] ? got[1] : "";
}

/** 这一回合带着照片通知的话，取最近三张（data URL）。 */
export async function photosFor(came: string): Promise<string[]> {
  const ref = taggedRef(came);
  if (!ref) return [];
  const { withDb } = await import("./store");
  return withDb(async (sql) => (await sql<{ bytes: Buffer; mime: string }[]>`select f.bytes, f.mime from fretgone.violation_photo f
    join fretgone.violation_case c on c.ref = f.ref where f.ref = ${ref} and c.data->>'evidenceFor' = 'record' order by f.at desc limit 3`)
    .map((p) => `data:${p.mime};base64,${Buffer.from(p.bytes).toString("base64")}`)).catch(() => []);
}
