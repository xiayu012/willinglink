import { createHmac, timingSafeEqual } from "node:crypto";
import postgres from "postgres";
import { dispatchBuild, requestBuild } from "@/workers/gmail/feature-pipeline.mjs";

// 聊天里提出的自动开发（jimmy 2026-12-20：“开发好了……当场立即给这个用户使用”“不要一进入自动开发就结束了对话，就跟人一样”“不想等退出页面也很 OK”）。
// 这里只做两件事：把需求交出去并拿到一张凭条，凭条能查进度。对话本身不停，进度作为一句话告诉正在聊天的 AI。
// 凭条带签名：会话存在浏览器里不可信，不能让人改个编号去看别人的需求。

export type BuildRef = { id: number; key: string; what: string; at: number; told?: boolean };
export type BuildStatus = { id: number; status: "writing" | "ready" | "failed"; features: string[]; minutes: number };

const PER_DAY = 10;
/** 过了这么久还没好，当作没做成（工作流本身六十分钟超时）。 */
const GIVE_UP_MINUTES = 60;

const sign = (id: number) => createHmac("sha256", process.env.FEATURE_PIPELINE_SECRET?.trim() || "no-secret").update(`build:${id}`).digest("hex").slice(0, 24);
export const signedBuild = (b: unknown): b is BuildRef => {
  const r = b as BuildRef | null;
  if (!r || !Number.isInteger(r.id) || typeof r.key !== "string") return false;
  const want = sign(r.id);
  return r.key.length === want.length && timingSafeEqual(Buffer.from(r.key), Buffer.from(want));
};

async function withDb<T>(fallback: T, run: (sql: ReturnType<typeof postgres>) => Promise<T>): Promise<T> {
  const url = process.env.POSTGRES_URL?.trim();
  if (!url) return fallback;
  const sql = postgres(url, { max: 1, idle_timeout: 5 });
  try {
    return await run(sql);
  } catch (e) {
    console.warn("chat build failed", e instanceof Error ? e.message.slice(0, 160) : "unknown");
    return fallback;
  } finally {
    await sql.end().catch(() => {});
  }
}

/** 记单并立刻派给开发（不等收信程序十分钟一轮）。交不出去返回空。 */
export const startBuild = (build: { request: string; slug: string }) =>
  withDb<BuildRef | null>(null, async (sql) => {
    const [n] = await sql`select count(*)::int as n from fretgone.feature_request where community = 'web' and created_at > now() - interval '1 day'`;
    if (Number(n?.n ?? 0) >= PER_DAY) return null;
    const id = Number(await requestBuild(sql, { community: "web", requester: "web", ...build }));
    if (!id) return null;
    // jimmy 电脑上的守单程序开着（三分钟内打过记号）就排给它，用订阅额度（scripts/local-build.mjs）；不在就照旧走 GitHub。
    const [home] = await sql`select 1 as x from fretgone.funnel_event where flow = 'builder' and created_at > now() - interval '3 minutes' limit 1`;
    if (home) {
      await sql`update fretgone.feature_request set status = 'queued', updated_at = now() where id = ${id} and status = 'confirmed'`;
      return { id, key: sign(id), what: build.request.slice(0, 500), at: Date.now() };
    }
    // 先占住状态，收信程序的钟就不会再派一次；派不出去再还回去让它派。
    const [r] = await sql`update fretgone.feature_request set status = 'building', updated_at = now() where id = ${id} and status = 'confirmed' returning *`;
    if (r && !(await dispatchBuild(r).catch(() => false))) await sql`update fretgone.feature_request set status = 'confirmed' where id = ${id}`;
    return { id, key: sign(id), what: build.request.slice(0, 500), at: Date.now() };
  });

export const buildStatuses = (refs: BuildRef[]) =>
  withDb<BuildStatus[]>([], async (sql) => {
    const out: BuildStatus[] = [];
    for (const ref of refs.filter(signedBuild).slice(-6)) {
      const [r] = await sql`select status from fretgone.feature_request where id = ${ref.id} and community = 'web'`;
      if (!r) continue;
      const minutes = Math.round((Date.now() - ref.at) / 60_000);
      const status = r.status === "live" ? "ready" : r.status === "failed" || minutes > GIVE_UP_MINUTES ? "failed" : "writing";
      const [e] = status === "ready" ? await sql`select detail from fretgone.funnel_event where flow = 'feature_request' and step = 'built_ids' and ref = ${String(ref.id)} order by created_at desc limit 1` : [];
      out.push({ id: ref.id, status, features: String(e?.detail ?? "").split(",").filter(Boolean), minutes });
    }
    return out;
  });

/** 给正在聊天的 AI 看的一句话。 */
export function buildNote(refs: BuildRef[], statuses: BuildStatus[]): string {
  return statuses
    .map((s) => {
      const what = refs.find((r) => r.id === s.id)?.what ?? "";
      const state = s.status === "ready" ? `ready and live now${s.features.length ? `: feature ${s.features.join(", ")}` : ""}` : s.status === "failed" ? "not finished: it did not work out this time" : `still being built (${s.minutes} of about 10 minutes)`;
      return `Something you had built for this person (${what}) is ${state}.`;
    })
    .join(" ");
}
