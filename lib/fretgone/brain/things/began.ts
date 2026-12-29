// 网页上开的表决、董事会、索赔案：开的那一刻记下是哪个浏览器，查进度时只认记下的，不猜。
// （2026-12-29：原来看“几分钟里提到过那个邮箱”，邻居、董事聊同一件事时，可能把别人的投票进度给他看。）
import type postgres from "postgres";

type Sql = ReturnType<typeof postgres>;
/** 从邮件来的不用记：按他的邮箱认。写失败不影响办事，只是以后查不到进度。 */
export async function noteBegan(thing: string, ref: string, key: string) {
  const vid = /^web:(.+)$/.exec(key)?.[1];
  if (vid && ref) await (await import("@/lib/fretgone/funnel")).recordStep("began", thing, ref, null, vid);
}
/** 这个浏览器开过的那几件的编号，拿去当子查询用。 */
export const beganBy = (sql: Sql, thing: string, vid: string) => sql`select ref from fretgone.funnel_event where flow = 'began' and step = ${thing} and vid = ${vid}`;
