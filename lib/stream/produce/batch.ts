import "server-only";

// 批量出图网页的后台（老板 2026-12-23）。网页在 app/stream-import/[token]，只有拿着口令的老板能用。
// - 文件不上传：浏览器读文件，一小批一小批把提示词发过来；库里只记指纹，不存原文。
// - 先“检查”：每条过 screenPrompt（./import.ts），结果按指纹记下；报错的不记，下次再筛。
// - 再“开始”：只有服务器自己筛过、记成 draw 的指纹才排单。网页没有任何办法跳过或放宽筛查。
// - 直接进老板原来那份工作流（不选动漫/写实：老板说他的工作流自己会判断）。
// - 显卡：网页可以选卡型和同时开几台，这里改 RunPod 上那个出图服务的设置，并记下“同时派几单”。
import { createHash, randomUUID, timingSafeEqual } from "node:crypto";
import { COMFY_FACTORY, COMFY_FLOWS, freshComfy } from "../comfy/genome";
import { db } from "../person";
import { dispatch, enqueueBatch, IMPORT_OWNER } from "../queue";
import { type Gpu, GPUS, MAX_WORKERS } from "./batch-plan";
import { forgetGpuSetting, type GpuSetting, gpuSetting } from "./gpu-setting";
import { screenPrompt } from "./import";
export { gpuSetting } from "./gpu-setting";

export const IMPORT_FLOW = COMFY_FLOWS.anime;

const runpodKey = () =>
  (process.env.RUNPOD_COMFY_API_KEY || process.env.RUNPOD_API_KEY)?.trim() ??
  "";
// 只在本机测试时换成假的；线上不设，就是 RunPod
const REST_BASE = () =>
  process.env.RUNPOD_REST_BASE?.trim() || "https://rest.runpod.io";
const endpointId = () => process.env.RUNPOD_COMFY_ENDPOINT_ID?.trim() ?? "";

function dailyUsd() {
  const n = Number(process.env.STREAM_COMFY_DAILY_USD ?? 3);
  return Number.isFinite(n) && n >= 0 ? n : 3;
}
function imageUsd() {
  const n = Number(process.env.STREAM_COMFY_IMAGE_USD ?? 0.06);
  return Number.isFinite(n) && n > 0 ? n : 0.06;
}

export const fingerprint = (positive: string, negative: string) =>
  createHash("sha256")
    .update(`${positive.trim()}\n${negative.trim()}`)
    .digest("hex");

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

// ── 显卡设置 ────────────────────────────────────────────────

/** RunPod 上那个出图服务现在的设置（读不到就是 null，页面照样能用）。 */
export async function readEndpoint(): Promise<{
  gpuTypeIds: string[];
  workersMax: number;
} | null> {
  if (!runpodKey() || !endpointId()) {
    return null;
  }
  try {
    const response = await fetch(
      `${REST_BASE()}/v1/endpoints/${endpointId()}`,
      {
        headers: { authorization: `Bearer ${runpodKey()}` },
        signal: AbortSignal.timeout(10_000),
      }
    );
    if (!response.ok) {
      return null;
    }
    const data = (await response.json()) as {
      gpuTypeIds?: string[];
      workersMax?: number;
    };
    return {
      gpuTypeIds: data.gpuTypeIds ?? [],
      workersMax: data.workersMax ?? 0,
    };
  } catch {
    return null;
  }
}

/** 换卡型、改最多几台。RunPod 不让改就把原因带回去，页面照实说。 */
/**
 * 台数只靠网站自己“同时派几单”控制，直接存下，不用改 RunPod（RunPod 那边最多台数已经放到 5）。
 * 只有换卡型才去改 RunPod 的服务设置；改不成只影响卡型，照实说原因，台数照样生效。
 */
export async function applyGpu(
  setting: GpuSetting
): Promise<{ ok: true } | { ok: false; why: string }> {
  const gpu = GPUS.find((g) => g.key === setting.gpu);
  const workers = Math.min(
    MAX_WORKERS,
    Math.max(1, Math.floor(setting.workers))
  );
  if (!gpu) {
    return { ok: false, why: "没有这种显卡" };
  }
  const now = await gpuSetting();
  let card = now.gpu;
  let why: string | null = null;
  if (gpu.key !== now.gpu) {
    why = await patchCard(gpu);
    if (!why) {
      card = gpu.key;
    }
  }
  const sql = db();
  try {
    const value = { gpu: card, workers };
    await sql`
      insert into stream.setting (key, value) values ('comfy_gpu', ${sql.json(value)})
      on conflict (key) do update set value = excluded.value, updated_at = now()`;
    forgetGpuSetting();
  } finally {
    await sql.end();
  }
  return why ? { ok: false, why } : { ok: true };
}

/** 改 RunPod 服务的卡型。成了返回 null，不成返回人话原因。 */
async function patchCard(gpu: Gpu): Promise<string | null> {
  if (!runpodKey() || !endpointId()) {
    return "网站上没有配 RunPod 的钥匙或服务编号";
  }
  try {
    const response = await fetch(
      `${REST_BASE()}/v1/endpoints/${endpointId()}`,
      {
        method: "PATCH",
        headers: {
          authorization: `Bearer ${runpodKey()}`,
          "content-type": "application/json",
        },
        body: JSON.stringify({ gpuTypeIds: gpu.ids }),
        signal: AbortSignal.timeout(15_000),
      }
    );
    if (!response.ok) {
      const text = (await response.text().catch(() => "")).slice(0, 200);
      return response.status === 401 || response.status === 403
        ? "RunPod 的钥匙没有改服务设置的权限"
        : `RunPod 回了 ${response.status} ${text}`;
    }
    return null;
  } catch {
    return "连不上 RunPod";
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

// ── 每一批 ──────────────────────────────────────────────────

export async function createBatch(file: string, first: number, last: number) {
  const sql = db();
  try {
    const [row] = await sql<{ id: string }[]>`
      insert into stream.import_batch (file, first_row, last_row)
      values (${file.slice(0, 200)}, ${first}, ${last}) returning id`;
    return row.id;
  } finally {
    await sql.end();
  }
}

export type Row = { positive?: unknown; negative?: unknown };
const clean = (row: Row) => ({
  positive: typeof row.positive === "string" ? row.positive.trim() : "",
  negative: typeof row.negative === "string" ? row.negative.trim() : "",
});

/** 检查一小批：筛过的、重复的、空的分别算数。报错的再试一次，还错就算报错，不记。 */
export async function checkRows(batchId: string, rows: Row[]) {
  const tally = { draw: 0, skip: 0, error: 0, empty: 0, duplicate: 0 };
  const items = rows.slice(0, 20).map(clean);
  const sql = db();
  try {
    const prints = items.map((r) => fingerprint(r.positive, r.negative));
    const known = new Map(
      (
        await sql<{ fingerprint: string; mine: boolean; verdict: string }[]>`
          select fingerprint, batch_id = ${batchId} as mine, verdict
          from stream.import_item where fingerprint = any(${prints})`
      ).map((r) => [r.fingerprint, r])
    );
    const seen = new Set<string>();
    const fresh: { print: string; positive: string; negative: string }[] = [];
    items.forEach((item, i) => {
      const had = known.get(prints[i]);
      if (!item.positive) {
        tally.empty += 1;
      } else if (seen.has(prints[i])) {
        tally.duplicate += 1;
      } else if (had?.mine) {
        // 这一批自己以前查过的（再点一次检查）：照旧算进能画 / 没过，不重新花钱
        seen.add(prints[i]);
        tally[had.verdict === "draw" ? "draw" : "skip"] += 1;
      } else if (had) {
        seen.add(prints[i]);
        tally.duplicate += 1;
      } else {
        seen.add(prints[i]);
        fresh.push({ print: prints[i], ...item });
      }
    });
    const verdicts = await Promise.all(
      fresh.map(async (f) => {
        let v = await screenPrompt(f.positive, f.negative);
        if (v === "error") {
          v = await screenPrompt(f.positive, f.negative);
        }
        return v;
      })
    );
    for (const [i, verdict] of verdicts.entries()) {
      tally[verdict] += 1;
      if (verdict !== "error") {
        await sql`
          insert into stream.import_item (fingerprint, batch_id, verdict)
          values (${fresh[i].print}, ${batchId}, ${verdict})
          on conflict (fingerprint) do nothing`;
      }
    }
    return tally;
  } finally {
    await sql.end();
  }
}

/** 排单：只排这一批里、服务器自己筛过记成 draw、还没排过的。 */
export async function startRows(batchId: string, rows: Row[]) {
  const items = rows
    .slice(0, 50)
    .map(clean)
    .filter((r) => r.positive);
  const sql = db();
  let picked: {
    print: string;
    positive: string;
    negative: string;
    id: string;
  }[];
  try {
    const prints = items.map((r) => fingerprint(r.positive, r.negative));
    const ok = new Set(
      (
        await sql<{ fingerprint: string }[]>`
          select fingerprint from stream.import_item
          where fingerprint = any(${prints}) and batch_id = ${batchId}
            and verdict = 'draw' and artifact_id is null`
      ).map((r) => r.fingerprint)
    );
    const once = new Set<string>();
    picked = items.flatMap((item, i) => {
      if (!ok.has(prints[i]) || once.has(prints[i])) {
        return [];
      }
      once.add(prints[i]);
      return [{ print: prints[i], ...item, id: randomUUID() }];
    });
  } finally {
    await sql.end();
  }
  if (picked.length === 0) {
    return 0;
  }
  await enqueueBatch(
    IMPORT_OWNER,
    COMFY_FACTORY,
    picked.map((p) => ({
      id: p.id,
      genome: {
        ...freshComfy(p.positive, Math.random),
        flow: IMPORT_FLOW,
        ...(p.negative ? { negative: p.negative.slice(0, 2000) } : {}),
      },
      arm: "control" as const,
      maker: null,
      parents: [],
    }))
  );
  const s2 = db();
  try {
    for (const p of picked) {
      await s2`update stream.import_item set artifact_id = ${p.id}
        where fingerprint = ${p.print} and artifact_id is null`;
    }
    // 这一批暂停着：新排的也先停着
    await s2`
      update stream.job set status = 'paused'
      where status = 'queued' and artifact_id = any(${picked.map((p) => p.id)}::uuid[])
        and exists (select 1 from stream.import_batch b where b.id = ${batchId} and b.paused)`;
  } finally {
    await s2.end();
  }
  await dispatch().catch((error) => console.error("[stream/batch]", error));
  return picked.length;
}

export async function batchAction(
  batchId: string,
  action: "pause" | "resume" | "cancel" | "takedown"
) {
  const sql = db();
  try {
    const jobs = sql`select a.artifact_id from stream.import_item a where a.batch_id = ${batchId} and a.artifact_id is not null`;
    if (action === "pause") {
      await sql`update stream.import_batch set paused = true where id = ${batchId}`;
      await sql`update stream.job set status = 'paused'
        where status = 'queued' and artifact_id in (${jobs})`;
    } else if (action === "resume") {
      await sql`update stream.import_batch set paused = false where id = ${batchId}`;
      await sql`update stream.job set status = 'queued'
        where status = 'paused' and artifact_id in (${jobs})`;
    } else if (action === "cancel") {
      await sql`update stream.job set status = 'dropped', finished_at = now()
        where status in ('queued', 'paused') and artifact_id in (${jobs})`;
    } else {
      // 整批撤下：已经画好的从信息流里拿掉（跟举报下架同一个办法，图留着，审核页能放回）
      await sql`update stream.job set status = 'dropped', finished_at = now()
        where status in ('queued', 'paused') and artifact_id in (${jobs})`;
      await sql`
        insert into stream.moderation (artifact_id, reason, hidden_at)
        select i.artifact_id, 'other', now() from stream.import_item i
        join stream.image im on im.artifact_id = i.artifact_id
        where i.batch_id = ${batchId}
        on conflict (artifact_id) do update set hidden_at = coalesce(stream.moderation.hidden_at, now())`;
    }
  } finally {
    await sql.end();
  }
  if (action === "resume") {
    await dispatch().catch((error) => console.error("[stream/batch]", error));
  }
}

// ── 页面上看的数 ───────────────────────────────────────────

export type Batch = {
  id: string;
  file: string;
  first_row: number;
  last_row: number;
  created_at: Date;
  paused: boolean;
  passed: number;
  skipped: number;
  not_started: number;
  queued: number;
  paused_jobs: number;
  drawing: number;
  stuck: number;
  in_feed: number;
  locked: number;
  taken_down: number;
  failed: number;
  dropped: number;
  retried: number;
  avg_exec_ms: number | null;
  avg_delay_ms: number | null;
  first_done: Date | null;
  last_done: Date | null;
  reasons: { why: string; n: number }[];
  thumbs: string[] | null;
  gpus: string[] | null;
};

export async function overview() {
  const sql = db();
  try {
    const [today] = await sql<
      {
        done: number;
        running: number;
        queued: number;
        paused: number;
        exec_s: number;
        untimed: number;
        failed: number;
      }[]
    >`
      select
        count(*) filter (where status = 'done' and finished_at > now() - interval '1 day')::int done,
        count(*) filter (where status = 'running')::int running,
        count(*) filter (where status = 'queued')::int queued,
        count(*) filter (where status = 'paused')::int paused,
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
    // 每一批卡在哪一步：只按库里的状态推断，不额外去刷信息流验证。
    // 进了公共信息流 = 图存好了、没被撤下（导入的图不用点发布，画好就在公共池）。
    const batches = await sql<Batch[]>`
      select b.id, b.file, b.first_row, b.last_row, b.created_at, b.paused,
        count(i.*) filter (where i.verdict = 'draw')::int passed,
        count(i.*) filter (where i.verdict = 'skip')::int skipped,
        count(i.*) filter (where i.verdict = 'draw' and i.artifact_id is null)::int not_started,
        count(j.*) filter (where j.status = 'queued')::int queued,
        count(j.*) filter (where j.status = 'paused')::int paused_jobs,
        count(j.*) filter (where j.status = 'running' and j.started_at > now() - interval '20 minutes')::int drawing,
        count(j.*) filter (where j.status = 'running' and j.started_at <= now() - interval '20 minutes')::int stuck,
        count(j.*) filter (where j.status = 'done' and im.artifact_id is not null and m.hidden_at is null)::int in_feed,
        count(j.*) filter (where j.status = 'done' and m.hidden_at is not null and m.reason <> 'other')::int locked,
        count(j.*) filter (where j.status = 'done' and m.hidden_at is not null and m.reason = 'other')::int taken_down,
        count(j.*) filter (where j.status = 'failed')::int failed,
        count(j.*) filter (where j.status = 'dropped')::int dropped,
        count(j.*) filter (where j.attempts > 0)::int retried,
        round(avg(j.exec_ms) filter (where j.status = 'done'))::int avg_exec_ms,
        round(avg(j.delay_ms) filter (where j.status = 'done'))::int avg_delay_ms,
        min(j.finished_at) filter (where j.status = 'done') first_done,
        max(j.finished_at) filter (where j.status = 'done') last_done,
        (select coalesce(jsonb_agg(jsonb_build_object('why', why, 'n', n)), '[]') from (
          select coalesce(j2.error, '没写原因') why, count(*)::int n
          from stream.import_item i2 join stream.job j2 on j2.artifact_id = i2.artifact_id
          where i2.batch_id = b.id and j2.status = 'failed' group by 1 order by 2 desc) r) reasons,
        (array_agg(i.artifact_id::text order by j.finished_at desc)
          filter (where j.status = 'done' and im.artifact_id is not null and m.hidden_at is null))[1:12] thumbs,
        array_agg(distinct j.gpu) filter (where j.gpu is not null) gpus
      from stream.import_batch b
      left join stream.import_item i on i.batch_id = b.id
      left join stream.job j on j.artifact_id = i.artifact_id
      left join stream.image im on im.artifact_id = i.artifact_id
      left join stream.moderation m on m.artifact_id = i.artifact_id
      group by b.id order by b.created_at desc limit 30`;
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
      paused: today.paused,
      failedToday: today.failed,
      refusal: refusal?.value ?? null,
      batches,
    };
  } finally {
    await sql.end();
  }
}

export { COLD_START_SECONDS, estimate } from "./batch-plan";
