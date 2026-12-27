import postgres from "postgres";

// 每个人一盘（jimmy 2026-12-20：“餐具加一个食物，就是一个个人版的 AI……只要是他自己的聊天记录就给他放在他的盘子里”）。
// 借用 fretgone.funnel_event（flow = 'plate'）：step 是这个人的键（web:<浏览器号>、email:<地址>、sms:<号码>），ref 是 IP 的散列，detail 是这一来一回。
// 认人不写匹配规则：把事实给 AI（靠什么认出来的、网络和设备变没变），要不要随口核一句由它自己判断（jimmy 2026-12-20：
// “抽查这个事情……我不是叫你一定要执行，只是告诉你身上有什么能力”）。只守一条：只是“可能是他”的记录，没把握前不能讲给眼前这个人。
// l：这一轮写的信（事后观察要看得到信写成了什么）；t：我们自己的浏览器；x：事后给这个人发过的更正（scripts/watch-chats.mjs 写入）。
type Turn = { c: string; u: string; a: string; d?: string; l?: { id: string; body: string; v?: unknown }[]; t?: 1; x?: string; /** 哪一段对话（state.cid）。 */ k?: string };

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

export const remember = (key: string, ip: string, channel: string, said: string, answered: string, on = "", more: { letters?: { id: string; body?: string; values?: unknown }[]; team?: boolean; cid?: string } = {}) =>
  withDb(undefined, async (sql) => {
    if (!key || !said.trim()) return;
    const l = (more.letters ?? []).slice(0, 4).map((x) => ({ id: x.id, body: (x.body ?? JSON.stringify(x.values ?? {})).slice(0, 5000), v: x.values ?? {} }));
    const turn: Turn = { c: channel, u: said.slice(0, 3000), a: answered.slice(0, 6000), ...(on ? { d: on } : {}), ...(l.length ? { l } : {}), ...(more.team ? { t: 1 as const } : {}), ...(more.cid ? { k: more.cid } : {}) };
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

// 只认他自己的键（浏览器、写信来的地址、打来的号码）。话里打出来的邮箱和电话谁都打得出，也不去翻（jimmy 2026-12-26 同意）。
// 只靠“同一个网络”找来的记录不再给 AI 看（2026-12-26）：公寓楼、手机网络常常几十上百人共用一个地址。
// 原来只叮嘱它“没把握别透露”，线上照样把另一段对话里的姓名和经过写进了眼前这个人的信。不给它看，才不会漏。
/** 眼前这段对话已经在会话里的那几轮不重复给，别的对话照给。fresh 是这一段还没有记录；
 *  没记对话编号的旧行认不出是哪一段，照旧按渠道去掉。
 *  2026-12-27 线上：原来整个渠道都去掉，新开的对话第二句起就忘了他以前说过什么。 */
export const elsewhere = <R extends { detail: string | null }>(rows: R[], channel: string, fresh: boolean, cid?: string): R[] =>
  fresh ? [...rows] : rows.filter((r) => {
    try {
      const t = JSON.parse(r.detail ?? "") as Turn;
      // 眼前这段还没编号（只回过固定话），记过编号的就都是别的对话。
      return t.k ? t.k !== cid : t.c !== channel;
    } catch {
      return false;
    }
  });
/** channel 是这次从哪儿来。 */
export const recall = (key: string, ip: string, channel: string, fresh: boolean, on = "", cid?: string) =>
  withDb("", async (sql) => {
    const own = key ? await sql<{ detail: string | null; ref: string | null; created_at: Date }[]>`select detail, ref, created_at from fretgone.funnel_event where flow = 'plate' and step = ${key}
      and created_at > now() - interval '180 days' order by created_at desc limit 14` : [];
    const mine = lines(elsewhere(own, channel, fresh, cid).reverse(), true);
    const how = key.startsWith("email:") ? "their own email address" : key.startsWith("sms:") ? "their own phone number" : "the same web browser as before";
    const last = own[0];
    let before = "";
    try {
      before = (JSON.parse(last?.detail ?? "") as Turn).d ?? "";
    } catch {}
    const changed = [ip && last?.ref && last.ref !== ip ? "a different network" : "", on && before && on !== before ? `a different device (${before} before, ${on} now)` : ""].filter(Boolean).join(" and ");
    return [
      mine && `YOUR RECORD with this person, recognised by ${how}${changed ? `; this time from ${changed}` : ""}. Just talk with them and use it naturally, never recite it. A new network or device is usually nothing. Only if something really seems off, check in passing about something from the past, as an acquaintance would:\n${mine}`,
    ].filter(Boolean).join("\n\n");
  });
