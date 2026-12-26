import { POST as brain } from "@/app/api/open/brain/route";
import { askApi, type Key } from "@/lib/fretgone/ask-api";
import { trialState } from "@/lib/fretgone/brain/due-step";
import { withDb } from "@/lib/fretgone/violation/store";

export const runtime = "nodejs";
export const maxDuration = 300;

/** 网站 AI 的 API，说明见 docs/FRETGONE_API.md，规矩见 lib/fretgone/ask-api.ts。 */
export const POST = (request: Request) =>
  askApi(request, {
    key: (hash) => withDb(async (sql) => {
      const [r] = await sql<{ name: string; detail: string }[]>`select step as name, detail from fretgone.funnel_event where flow = 'api_key' and ref = ${hash} order by id desc limit 1`;
      return r ? ({ lab: false, per_day: 200, ...JSON.parse(r.detail || "{}"), name: r.name } as Key) : undefined;
    }).catch(() => undefined),
    // 先记这一次再数：同时来的几个也算得准。
    used: (name) => withDb(async (sql) => {
      await sql`insert into fretgone.funnel_event (flow, step) values ('api_call', ${name})`;
      const [r] = await sql<{ n: number }[]>`select count(*)::int as n from fretgone.funnel_event where flow = 'api_call' and step = ${name} and created_at > now() - interval '1 day'`;
      return r.n;
    }).catch(() => Number.POSITIVE_INFINITY),
    load: async (vid) => (await trialState(`web:${vid}`, "")) as Record<string, unknown> | undefined,
    brain,
  });
