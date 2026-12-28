import "server-only";

// 批量出图网页的后台（老板 2026-12-23）。网页在 app/stream-import/[token]，只有拿着口令的老板能用。
// - 文件不上传：浏览器读文件，一小批一小批把提示词发过来。
// - 一个按钮（老板 2026-12-23）：每条过 screenPrompt（./import.ts），过了的当场排单，没过的不画、把位置告诉页面。
//   网页没有任何办法跳过或放宽筛查。
// - 什么都不记：没有指纹、没有批次（老板 2026-12-23 叫撤掉：文件是固定的一份，记这些只带来毛病）。
//   所以同一条发两次就画两次；页面在老板手机上记着上次排到第几条。
// - 走哪条流程跟场记板共用一份（../comfy/genome.ts 的 COMFY_FLOWS），换模型只改那里（老板 2026-12-27）。
//   写实还是动漫，检查那一步顺便分好，页面上不用选。
// - 显卡：网页只改同时开几台（“同时派几单”）。
import { randomUUID, timingSafeEqual } from "node:crypto";
import { COMFY_FACTORY, freshComfy } from "../comfy/genome";
import { db } from "../person";
import { dispatch, enqueueBatch, IMPORT_OWNER } from "../queue";
import { type Gpu, GPUS, MAX_WORKERS } from "./batch-plan";
import { forgetGpuSetting, gpuSetting } from "./gpu-setting";
import { screenPrompt } from "./import";
import { markScreened } from "./screened";
export { gpuSetting } from "./gpu-setting";

function dailyUsd() {
  const n = Number(process.env.STREAM_COMFY_DAILY_USD ?? 3);
  return Number.isFinite(n) && n >= 0 ? n : 3;
}
function imageUsd() {
  const n = Number(process.env.STREAM_COMFY_IMAGE_USD ?? 0.06);
  return Number.isFinite(n) && n > 0 ? n : 0.06;
}

export async function isImportToken(token: string): Promise<boolean> {
  if (!token || token.length < 20) {
    return false;
  }
  const sql = db();
  try {
    const [row] = await sql<{ value: string }[]>`
      select value #>> '{}' as value from stream.setting where key = 'import_token'`;
    const a = Buffer.from(token);
    const b = Buffer.from(row?.value ?? "");
    return b.length > 0 && a.length === b.length && timingSafeEqual(a, b);
  } finally {
    await sql.end();
  }
}

// ── 台数 ────────────────────────────────────────────────────

/** 同时开几台：网站自己控制“同时派几单”，直接存下，不用改 RunPod（那边最多台数已经放到 5）。 */
export async function setWorkers(count: number) {
  const workers = Math.min(MAX_WORKERS, Math.max(1, Math.floor(count) || 1));
  const now = await gpuSetting();
  const sql = db();
  try {
    await sql`
      insert into stream.setting (key, value) values ('comfy_gpu', ${sql.json({ gpu: now.gpu, workers })})
      on conflict (key) do update set value = excluded.value, updated_at = now()`;
    forgetGpuSetting();
  } finally {
    await sql.end();
  }
}

/** 每种卡实测画一张几秒（最近 50 张），没跑过的用估计值。 */
async function measured(): Promise<Record<string, number>> {
  const sql = db();
  try {
    const rows = await sql<{ gpu: string; seconds: number; n: number }[]>`
      select gpu, avg(exec_ms)::float / 1000 as seconds, count(*)::int n from (
        select gpu, exec_ms, row_number() over (partition by gpu order by finished_at desc) rn
        from stream.job where status = 'done' and exec_ms is not null and gpu is not null
      ) x where rn <= 50 group by gpu`;
    return Object.fromEntries(
      rows.filter((r) => r.n >= 3).map((r) => [r.gpu, r.seconds])
    );
  } finally {
    await sql.end();
  }
}

export async function gpuTable(): Promise<Gpu[]> {
  const real = await measured().catch(() => ({}) as Record<string, number>);
  return GPUS.map((g) =>
    real[g.key]
      ? { ...g, seconds: Math.round(real[g.key]), estimated: false }
      : g
  );
}

// ── 检查并排单 ──────────────────────────────────────────────

export type Row = { positive?: unknown; negative?: unknown };
const clean = (row: Row) => ({
  positive: typeof row.positive === "string" ? row.positive.trim() : "",
  negative: typeof row.negative === "string" ? row.negative.trim() : "",
});

/**
 * 一小批（最多 20 条）：每条过检查，过了的排进出图队列。
 * 回给页面的只有数字和位置（从 0 数）：skipped 没过（含没有正向词的），errored 检查出错两次、没画。
 */
export async function runRows(rows: Row[]) {
  const items = rows.slice(0, 20).map(clean);
  const checked = await Promise.all(
    items.map(async (item) => {
      if (!item.positive) {
        return { ...item, verdict: "skip" as const, style: null };
      }
      let seen = await screenPrompt(item.positive, item.negative);
      if (seen.verdict === "error") {
        seen = await screenPrompt(item.positive, item.negative);
      }
      return { ...item, ...seen };
    })
  );
  const passed = checked.filter((c) => c.verdict === "draw");
  if (passed.length > 0) {
    const ids = passed.map(() => randomUUID());
    await enqueueBatch(
      IMPORT_OWNER,
      COMFY_FACTORY,
      passed.map((p, n) => ({
        id: ids[n],
        genome: {
          ...freshComfy(p.positive, Math.random, p.style),
          ...(p.negative ? { negative: p.negative.slice(0, 2000) } : {}),
        },
        arm: "control" as const,
        maker: null,
        parents: [],
      }))
    );
    // 记不上也不算排单失败：打开首页时会补查（./screened.ts）
    await markScreened(ids, "pass").catch((error) =>
      console.error("[stream/batch]", error)
    );
    await dispatch().catch((error) => console.error("[stream/batch]", error));
  }
  const at = (hit: (verdict: unknown) => boolean) =>
    checked.flatMap((c, i) => (hit(c.verdict) ? [i] : []));
  return {
    queued: passed.length,
    skipped: at((v) => v === "skip"),
    // 认不得的回话也算出错，页面看得见（12-28 检查文件被换成旧写法，一张没画也没报错）
    errored: at((v) => v !== "draw" && v !== "skip"),
  };
}

// ── 页面上看的数 ───────────────────────────────────────────

export async function overview() {
  const sql = db();
  try {
    const [today] = await sql<
      {
        done: number;
        running: number;
        queued: number;
        exec_s: number;
        untimed: number;
        failed: number;
      }[]
    >`
      select
        count(*) filter (where status = 'done' and finished_at > now() - interval '1 day')::int done,
        count(*) filter (where status = 'running')::int running,
        count(*) filter (where status = 'queued')::int queued,
        count(*) filter (where status = 'failed' and finished_at > now() - interval '1 day')::int failed,
        coalesce(sum(exec_ms) filter (where status = 'done' and finished_at > now() - interval '1 day'), 0)::float / 1000 as exec_s,
        count(*) filter (where status = 'done' and finished_at > now() - interval '1 day' and exec_ms is null)::int untimed
      from stream.job where kind = 'comfy'`;
    const [spend] = await sql<{ usd: number }[]>`
      select coalesce(sum(j.exec_ms::float / 1000 * case j.gpu ${sql.unsafe(
        GPUS.map((g) => `when '${g.key}' then ${g.hourly / 3600}`).join(" ")
      )} else ${GPUS[0].hourly / 3600} end), 0) as usd
      from stream.job j where j.kind = 'comfy' and j.status = 'done'
        and j.finished_at > now() - interval '1 day' and j.exec_ms is not null`;
    const [refusal] = await sql<{ value: { status: number; at: string } }[]>`
      select value from stream.setting where key = 'comfy_refusal'
        and updated_at > now() - interval '2 hours'`;
    const cap = Math.floor(dailyUsd() / imageUsd());
    return {
      dailyUsd: dailyUsd(),
      spentUsd:
        Math.round((spend.usd + today.untimed * imageUsd()) * 100) / 100,
      doneToday: today.done,
      leftToday: Math.max(0, cap - today.done - today.running),
      cap,
      running: today.running,
      queued: today.queued,
      failedToday: today.failed,
      refusal: refusal?.value ?? null,
    };
  } finally {
    await sql.end();
  }
}

export { COLD_START_SECONDS, estimate } from "./batch-plan";
