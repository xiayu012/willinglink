import { after } from "next/server";
import postgres from "postgres";
import { recordPaid } from "@/lib/fretgone/brain/spend";
import { KINDS, lookUpCourt, PLACE, tripSheet } from "@/workers/gmail/court-trip.mjs";
import { MEETING_STATES } from "@/workers/gmail/special-meeting-states.mjs";

// “去法院那一趟”：收州名和县名（或城市名），当场去法院官网查怎么递交（2026-12-22，做法见 workers/gmail/court-trip.mjs）。
// 查过的存 30 天，同一个地方的下一个人直接用；什么都没查到的只记一天，免得一次没查到就一直没有。
export const dynamic = "force-dynamic";
export const maxDuration = 120;

const HOUR = 3_600_000;
const hits = new Map<string, number[]>();
function allowed(ip: string) {
  const now = Date.now();
  const recent = (hits.get(ip) || []).filter((t) => now - t < HOUR);
  if (recent.length >= 12) return false;
  hits.set(ip, [...recent, now]);
  if (hits.size > 5000) for (const [k, v] of hits) if (!v.some((t) => now - t < HOUR)) hits.delete(k);
  return true;
}

/** 按 IP 猜他大概在哪个城市，只当一个可以点的提示，不存。 */
export async function GET(request: Request) {
  const h = (n: string) => request.headers.get(n) ?? "";
  let city = "";
  try {
    city = decodeURIComponent(h("x-vercel-ip-city"));
  } catch {}
  return Response.json(h("x-vercel-ip-country") === "US" && PLACE.test(city) ? { city, region: h("x-vercel-ip-country-region") } : {}, { headers: { "cache-control": "private, no-store" } });
}

type Items = Parameters<typeof tripSheet>[0]["items"];

export async function POST(request: Request) {
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  if (!allowed(ip)) return Response.json({ error: "That is the limit for this hour. Please try again later." }, { status: 429 });
  let body: { state?: unknown; place?: unknown; kind?: unknown };
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Bad request" }, { status: 400 });
  }
  const state = typeof body.state === "string" ? body.state : "";
  const place = typeof body.place === "string" ? body.place.trim().replace(/\s+/g, " ") : "";
  if (!(MEETING_STATES as readonly string[]).includes(state) || !PLACE.test(place)) return Response.json({ error: "Please give a state and a county or city name." }, { status: 400 });
  const kind = typeof body.kind === "string" && KINDS.includes(body.kind) ? body.kind : "harassment";
  const today = new Date().toLocaleDateString("en-CA", { timeZone: "America/Los_Angeles" });
  // 同一个县、不同的申请各存一份；防骚扰那种沿用原来的键。地名里不会有冒号，不会撞。
  // 后面的数字：摘答案的规矩改了就加一，旧答案不再用。
  const key = `${kind === "harassment" ? "" : `${kind} 2: `}${place.toLowerCase().replace(/\bcounty\b/g, "county").trim()}`;
  const url = process.env.POSTGRES_URL?.trim();
  const sql = url ? postgres(url, { max: 1, idle_timeout: 5 }) : null;
  try {
    const [old] = sql ? await sql`select items, to_char(checked_on, 'YYYY-MM-DD') as day from fretgone.court_trip where state = ${state} and place = ${key}
      and checked_on > current_date - (case when items = '{}'::jsonb then 1 else 30 end)::int`.catch(() => []) : [];
    if (old) return Response.json(tripSheet({ state, place, items: old.items as Items, checked: old.day, kind }));
    const token = process.env.AI_GATEWAY_API_KEY?.trim() || process.env.VERCEL_OIDC_TOKEN?.trim();
    if (!token) return Response.json({ error: "The court lookup is not available right now." }, { status: 503 });
    let usd = 0;
    after(() => recordPaid("court_trip", usd));
    const chat = async (b: object) => {
      const res = await fetch("https://ai-gateway.vercel.sh/v1/chat/completions", { method: "POST", headers: { authorization: `Bearer ${token}`, "content-type": "application/json" }, body: JSON.stringify(b), signal: AbortSignal.timeout(60_000) });
      if (!res.ok) throw new Error(`gateway ${res.status}`);
      const j = (await res.json()) as { choices?: { message?: { content?: string } }[]; usage?: { cost?: number } };
      usd += Number(j.usage?.cost ?? 0);
      return { text: String(j.choices?.[0]?.message?.content ?? "") };
    };
    const items = (await lookUpCourt({ state, place, chat, kind })) as Items;
    if (sql) await sql`insert into fretgone.court_trip (state, place, items, checked_on) values (${state}, ${key}, ${sql.json(items as never)}, ${today})
      on conflict (state, place) do update set items = excluded.items, checked_on = excluded.checked_on`.catch((e) => console.warn("court trip not saved", String(e?.message).slice(0, 120)));
    return Response.json(tripSheet({ state, place, items, checked: today, kind }));
  } catch (e) {
    console.warn("court trip failed", e instanceof Error ? e.message.slice(0, 160) : "unknown");
    return Response.json({ error: "We could not look up that court just now. Please try again in a minute, or call the court clerk." }, { status: 502 });
  } finally {
    await sql?.end().catch(() => {});
  }
}
