import postgres from "postgres";

// 每个人一盘（jimmy 2026-12-20：“餐具加一个食物，就是一个个人版的 AI……只要是他自己的聊天记录就给他放在他的盘子里”）。
// 借用 fretgone.funnel_event（flow = 'plate'）：step 是这个人的键（web:<浏览器号>、email:<地址>、sms:<号码>），ref 是 IP 的散列，detail 是这一来一回。
// 认人不写匹配规则：把事实给 AI（靠什么认出来的、网络和设备变没变），要不要随口核一句由它自己判断（jimmy 2026-12-20：
// “抽查这个事情……我不是叫你一定要执行，只是告诉你身上有什么能力”）。只守一条：只是“可能是他”的记录，没把握前不能讲给眼前这个人。
type Turn = { c: string; u: string; a: string; d?: string };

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

export const remember = (key: string, ip: string, channel: string, said: string, answered: string, on = "") =>
  withDb(undefined, async (sql) => {
    if (!key || !said.trim()) return;
    const turn: Turn = { c: channel, u: said.slice(0, 1500), a: answered.slice(0, 2000), ...(on ? { d: on } : {}) };
    await sql`insert into fretgone.funnel_event (flow, step, ref, detail) values ('plate', ${key}, ${ip || null}, ${JSON.stringify(turn)})`;
  });

/** 打在话里的邮箱和电话：只算线索，不算凭证。 */
export function mentioned(text: string): string[] {
  const emails = (text.match(/[^\s@,;<>()"']+@[^\s@,;<>()"']+\.[a-z]{2,}/gi) ?? []).map((e) => `email:${e.toLowerCase()}`);
  const phones = (text.match(/\+?1?[ .-]?\(?\d{3}\)?[ .-]?\d{3}[ .-]?\d{4}\b/g) ?? []).map((p) => `sms:+1${p.replace(/\D/g, "").slice(-10)}`);
  return [...new Set([...emails, ...phones])].slice(0, 3);
}

const lines = (rows: { detail: string | null; created_at: Date }[]) =>
  rows.reverse().flatMap((r) => {
    try {
      const t = JSON.parse(r.detail ?? "") as Turn;
      return [`${new Date(r.created_at).toISOString().slice(0, 10)} by ${t.c} — They: ${t.u}\n  You: ${t.a.slice(0, 700)}`];
    } catch {
      return [];
    }
  }).join("\n").slice(-9000);

/** channel 是这次从哪儿来；fresh 是这次会话里还没有记录（有就不重复给本渠道的）。 */
export const recall = (key: string, said: string, ip: string, channel: string, fresh: boolean, on = "") =>
  withDb("", async (sql) => {
    const own = key ? await sql<{ detail: string | null; ref: string | null; created_at: Date }[]>`select detail, ref, created_at from fretgone.funnel_event where flow = 'plate' and step = ${key}
      and created_at > now() - interval '180 days' order by created_at desc limit 14` : [];
    const mine = lines(fresh ? [...own] : own.filter((r) => !String(r.detail).startsWith(`{"c":"${channel}"`)));
    const typed = mentioned(said).filter((k) => k !== key);
    const maybe = typed.length || (ip && !own.length)
      ? await sql<{ detail: string | null; created_at: Date }[]>`select detail, created_at from fretgone.funnel_event where flow = 'plate' and step <> ${key || "-"}
          and (step in ${sql(typed.length ? typed : ["-"])} or (${!own.length} and ref = ${ip || "-"})) and created_at > now() - interval '180 days' order by created_at desc limit 6`
      : [];
    const other = lines([...maybe]);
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
