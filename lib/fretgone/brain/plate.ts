import postgres from "postgres";
import { stateNamed } from "./states";

// 每个人一盘（jimmy 2026-12-20：“餐具加一个食物，就是一个个人版的 AI……只要是他自己的聊天记录就给他放在他的盘子里”）。
// 借用 fretgone.funnel_event（flow = 'plate'）：step 是这个人的键（web:<浏览器号>、email:<地址>、sms:<号码>），ref 是 IP 的散列，detail 是这一来一回。
// 认人不写匹配规则：把事实给 AI（靠什么认出来的、网络和设备变没变），要不要随口核一句由它自己判断（jimmy 2026-12-20：
// “抽查这个事情……我不是叫你一定要执行，只是告诉你身上有什么能力”）。只守一条：只是“可能是他”的记录，没把握前不能讲给眼前这个人。
// l：这一轮写的信（事后观察要看得到信写成了什么）；t：我们自己的浏览器；x：事后给这个人发过的更正（scripts/watch-chats.mjs 写入）。
type Turn = { c: string; u: string; a: string; d?: string; l?: { id: string; body: string; v?: unknown }[]; t?: 1; x?: string };

/** 从浏览器自报的字符串里认出大概是什么设备。 */
export const device = (ua: string | null) => (/iPhone|iPad|Android|Windows|Macintosh|Linux/.exec(ua ?? "")?.[0] ?? "");

async function withDb<T>(fallback: T, run: (sql: ReturnType<typeof postgres>) => Promise<T>): Promise<T> {
  const url = process.env.POSTGRES_URL?.trim();
  if (!url) return fallback;
  const sql = postgres(url, { max: 1, idle_timeout: 5 });
  try {
    return await run(sql);
  } catch (e) {
    console.warn("plate failed", e instanceof Error ? e.message.slice(0, 160) : "unknown");
    return fallback;
  } finally {
    await sql.end().catch(() => {});
  }
}

export const remember = (key: string, ip: string, channel: string, said: string, answered: string, on = "", more: { letters?: { id: string; body?: string; values?: unknown }[]; team?: boolean } = {}) =>
  withDb(undefined, async (sql) => {
    if (!key || !said.trim()) return;
    const l = (more.letters ?? []).slice(0, 4).map((x) => ({ id: x.id, body: (x.body ?? JSON.stringify(x.values ?? {})).slice(0, 5000), v: x.values ?? {} }));
    const turn: Turn = { c: channel, u: said.slice(0, 3000), a: answered.slice(0, 6000), ...(on ? { d: on } : {}), ...(l.length ? { l } : {}), ...(more.team ? { t: 1 as const } : {}) };
    await sql`insert into fretgone.funnel_event (flow, step, ref, detail) values ('plate', ${key}, ${ip || null}, ${JSON.stringify(turn)})`;
  });

/** 从存下的几轮里取出写过的信（同一种只留最近一封）。rows 从新到旧。 */
export function lettersIn(rows: { detail: string | null }[]): { id: string; values: unknown }[] {
  const seen = new Map<string, unknown>();
  for (const r of rows) {
    try {
      for (const x of (JSON.parse(r.detail ?? "") as Turn).l ?? []) if (x.v && !seen.has(x.id)) seen.set(x.id, x.v);
    } catch {}
  }
  return [...seen].slice(0, 6).reverse().map(([id, values]) => ({ id, values }));
}
/**
 * 邮件每封都是单独来的，没有网页那样带着的会话：把这个人最近三十天写过的信找回来，第二封邮件才知道案子走到哪一步
 * （2026-12-21 查出：原来邮件每次从零开始，读过的法条、说过的姓名地址都接不上）。
 */
export const lettersBefore = (key: string) =>
  withDb<{ id: string; values: unknown }[]>([], async (sql) =>
    key ? lettersIn(await sql<{ detail: string | null }[]>`select detail from fretgone.funnel_event where flow = 'plate' and step = ${key} and created_at > now() - interval '30 days' order by created_at desc limit 14`) : []);

/** 打在话里的邮箱和电话：只算线索，不算凭证。 */
export function mentioned(text: string): string[] {
  const emails = (text.match(/[^\s@,;<>()"']+@[^\s@,;<>()"']+\.[a-z]{2,}/gi) ?? []).map((e) => `email:${e.toLowerCase()}`);
  const phones = (text.match(/\+?1?[ .-]?\(?\d{3}\)?[ .-]?\d{3}[ .-]?\d{4}\b/g) ?? []).map((p) => `sms:+1${p.replace(/\D/g, "").slice(-10)}`);
  return [...new Set([...emails, ...phones])].slice(0, 3);
}

// 他自己的记录里，最近一轮要整段带上（连车里写的信）：信常排在回话八百字以后，只留前 700 字，隔天来问就看不到那封信（2026-12-24 线上实测）。
/** rows 从旧到新。whole：最近一轮不截短。 */
export const lines = (rows: { detail: string | null; created_at: Date }[], whole = false) =>
  rows.flatMap((r, i) => {
    try {
      const t = JSON.parse(r.detail ?? "") as Turn;
      const last = whole && i === rows.length - 1;
      const letters = last ? (t.l ?? []).map((x) => `\n  ${x.body.slice(0, 3000)}`).join("") : "";
      return [`${new Date(r.created_at).toISOString().slice(0, 10)} by ${t.c} — They: ${t.u.slice(0, 1500)}\n  You: ${t.a.slice(0, last ? 4000 : 700)}${letters}${t.x ? `\n  You corrected this later: ${t.x.slice(0, 700)}` : ""}`];
    } catch {
      return [];
    }
  }).join("\n").slice(-9000);

/**
 * 只靠“同一个网络”找来的记录：公寓楼、办公室常常共用网络，很可能是别人的（2026-12-21 线上实测：亚利桑那的业主第二句话就被同网络另一段弗吉尼亚的对话带偏）。
 * 只在对话刚开头、并且两边说的州不打架时才给 AI 看；聊起来以后，眼前这段对话自己就够了。
 */
export function sameNetworkFits(said: string, detail: string | null, fresh: boolean) {
  if (!fresh) return false;
  const [here, there] = [stateNamed(said), stateNamed(detail ?? "")];
  return !here.length || !there.length || here.some((x) => there.includes(x));
}

/** channel 是这次从哪儿来；fresh 是这次会话里还没有记录（有就不重复给本渠道的）。 */
export const recall = (key: string, said: string, ip: string, channel: string, fresh: boolean, on = "") =>
  withDb("", async (sql) => {
    const own = key ? await sql<{ detail: string | null; ref: string | null; created_at: Date }[]>`select detail, ref, created_at from fretgone.funnel_event where flow = 'plate' and step = ${key}
      and created_at > now() - interval '180 days' order by created_at desc limit 14` : [];
    const mine = lines((fresh ? [...own] : own.filter((r) => !String(r.detail).startsWith(`{"c":"${channel}"`))).reverse(), true);
    const typed = mentioned(said).filter((k) => k !== key);
    const maybe = typed.length || (ip && !own.length)
      ? await sql<{ step: string; detail: string | null; created_at: Date }[]>`select step, detail, created_at from fretgone.funnel_event where flow = 'plate' and step <> ${key || "-"}
          and (step in ${sql(typed.length ? typed : ["-"])} or (${!own.length} and ref = ${ip || "-"})) and created_at > now() - interval '180 days' order by created_at desc limit 6`
      : [];
    const other = lines(maybe.filter((r) => typed.includes(r.step) || sameNetworkFits(said, r.detail, fresh)).reverse());
    const how = key.startsWith("email:") ? "their own email address" : key.startsWith("sms:") ? "their own phone number" : "the same web browser as before";
    const last = own[0];
    let before = "";
    try {
      before = (JSON.parse(last?.detail ?? "") as Turn).d ?? "";
    } catch {}
    const changed = [ip && last?.ref && last.ref !== ip ? "a different network" : "", on && before && on !== before ? `a different device (${before} before, ${on} now)` : ""].filter(Boolean).join(" and ");
    return [
      mine && `YOUR RECORD with this person, recognised by ${how}${changed ? `; this time from ${changed}` : ""}. Just talk with them and use it naturally, never recite it. A new network or device is usually nothing. Only if something really seems off, check in passing about something from the past, as an acquaintance would:\n${mine}`,
      other && `ANOTHER RECORD that MAY be this person (they typed an address or number in it, or share a network with it; neighbors can share a network). Typing an address or sharing a network proves nothing, so do not reveal, quote or hint at anything in it until you are satisfied it is them. If it seems to matter, you decide how: ask about something only they would know without giving it away, or ask them to send you a line from that address or number:\n${other}`,
    ].filter(Boolean).join("\n\n");
  });
