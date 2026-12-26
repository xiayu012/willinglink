import { createHash } from "node:crypto";
import { unsealed } from "./brain/own-letter";

// 网站 AI 的 API（jimmy 2026-12-26：“我们的项目 AI 完全可以做成 API……以后可能还能用来放在别的地方……一瞬间就连开四个”）。
// 只是在网站那个入口（app/api/open/brain/route.ts）外面包一层：同一个 AI、同一套把关，进出换成干净的 JSON。
// 进：{ text, conversation? }，不用钥匙（jimmy 2026-12-26：“带个钥匙就麻烦了，这个没必要”），大家合起来一天 OPEN.per_day 次，免得有人把网关的钱花光。
// 出：{ conversation, reply, letter, next }。
// 对话存在服务器上，接着聊只要带回 conversation；它里面拼着钥匙的记号，拿别人的编号接不上。
// 钥匙只存指纹，在 funnel_event：flow='api_key'，step=名字，ref=指纹，detail={ lab, per_day }。开、关都用 scripts/api-key.mjs。
// lab：我们自己做试验的钥匙，不算真访客，可以带 options 里的开关。

export type Key = { name: string; lab: boolean; per_day: number };
type State = Record<string, unknown>;
type Deps = {
  key: (hash: string) => Promise<Key | undefined>;
  /** 今天用了几次（含这一次）。 */
  used: (name: string) => Promise<number>;
  load: (vid: string) => Promise<State | undefined>;
  brain: (request: Request) => Promise<Response>;
};

/** 没带钥匙的都算这一份。 */
export const OPEN: Key = { name: "open", lab: false, per_day: 100 };
export const hashKey = (key: string) => createHash("sha256").update(key).digest("hex");
const mark = (name: string) => createHash("sha256").update(`ask:${name}`).digest("hex").slice(0, 6);
const CONV = /^[a-f0-9]{16}$/;
/** 只有试验钥匙能带的开关，和团队测试页面用的是同一批。 */
const OPTIONS = ["model", "natural", "noRoutes", "noHand", "thinkFirst", "effort"];
const SITE = "https://fretgone.com";
const fail = (status: number, error: string) => Response.json({ error }, { status, headers: { "cache-control": "no-store" } });

type Offer = { id: string; title: string; what?: string; href?: string };
type Done = { t: string; text?: string; offers?: Offer[]; drafts?: { id: string; title: string; subject?: string; body?: string }[]; own?: { subject: string; body: string; at?: [number, number]; check?: string[] }; steps?: string[]; usd?: number };

/** 一次回答整理成给外面看的样子：话和信分开，信不混在话里。 */
export function shape(done: Done, conversation: string, lab: boolean) {
  const said = String(done.text ?? ""), at = done.own?.at;
  return {
    conversation,
    reply: unsealed(at ? `${said.slice(0, at[0]).trimEnd()}\n\n${said.slice(at[1]).trimStart()}` : said).trim(),
    letter: done.own ? { subject: done.own.subject, body: done.own.body, ...(done.own.check?.length ? { please_check: done.own.check } : {}) } : null,
    next: (done.offers ?? []).map((o) => ({ id: o.id, title: o.title, what: o.what ?? "", ...(o.href ? { url: new URL(o.href, SITE).href } : {}) })),
    ...(lab ? { steps: done.steps ?? [], cost_usd: done.usd ?? 0 } : {}),
  };
}

export async function askApi(request: Request, deps: Deps, fresh = () => crypto.randomUUID().replace(/-/g, "").slice(0, 10)): Promise<Response> {
  const auth = request.headers.get("authorization"), given = /^Bearer\s+(\S{20,200})$/i.exec(auth ?? "")?.[1];
  const key = !auth ? OPEN : given ? await deps.key(hashKey(given)) : undefined;
  if (!key) return fail(401, "That key is not valid. No key is needed: leave the Authorization header out.");
  const body = (await request.json().catch(() => null)) as { text?: unknown; conversation?: unknown; options?: unknown } | null;
  const text = typeof body?.text === "string" ? body.text.trim() : "";
  if (!text || text.length > 20_000) return fail(400, "Send { \"text\": \"...\" }, up to 20,000 characters.");
  const mine = mark(key.name);
  const old = body?.conversation === undefined ? "" : String(body.conversation);
  if (old && !(CONV.test(old) && old.startsWith(mine))) return fail(404, "No such conversation.");
  const conversation = old || `${mine}${fresh()}`, vid = `api-${conversation}`;
  const state = old ? await deps.load(vid) : undefined;
  if (old && !state) return fail(404, "No such conversation.");
  if ((await deps.used(key.name)) > key.per_day) return fail(429, "The limit for today has been reached. Please try again tomorrow.");

  const asked = body?.options && typeof body.options === "object" ? (body.options as Record<string, unknown>) : {};
  const options = key.lab ? Object.fromEntries(OPTIONS.filter((o) => o in asked).map((o) => [o, asked[o]])) : {};
  const res = await deps.brain(new Request(`${SITE}/api/open/brain`, {
    method: "POST",
    // 每小时的次数按对话算，不按来的网络地址：从一台机器同时开几个不会互相占名额。一天的总数在上面按钥匙算。
    headers: { "content-type": "application/json", cookie: `fg_vid=${vid}${key.lab ? "; fg_team=1" : ""}`, "x-forwarded-for": `api-${conversation}`, "user-agent": "fretgone-api" },
    body: JSON.stringify({ ...options, text, bare: true, ...(key.lab ? { test: true } : {}), ...(state ? { state } : {}) }),
  }));
  if (!res.ok) return fail(res.status === 429 ? 429 : 502, "The assistant could not answer just now. Please try again.");
  const lines = (await res.text()).trim().split("\n").flatMap((l) => { try { return [JSON.parse(l) as Done]; } catch { return []; } });
  const done = lines.findLast((l) => l.t === "done");
  if (!done) return fail(502, "The assistant could not answer just now. Please try again.");
  return Response.json(shape(done, conversation, key.lab), { headers: { "cache-control": "no-store" } });
}
