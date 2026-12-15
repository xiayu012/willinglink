import "server-only";

// 生产队列：刷和生成分开。浏览器只从「已经出好的作品」里取（shelfFor），
// 判断只负责往队列里排单（enqueueBatch），这里按类型、公平地把单子做掉。
// 以后加更重的东西（精美图、视频）= 在 KINDS 里加一种，前台一行不用改。

import { createHash, randomUUID } from "node:crypto";
import postgres from "postgres";
import { freshLatent, isLatentGenome, LATENT_FACTORY } from "./latent/genome";
import {
  embedImage,
  imagesFromOutput,
  renderLatent,
  SubmitError,
  submitLatent,
} from "./latent/render";
import {
  expireStale,
  loadImage,
  SOURCE_SINCE,
  saveEmbedding,
  saveImage,
  unembedded,
} from "./recipe/store";

function db() {
  const url = process.env.POSTGRES_URL?.trim();
  if (!url) {
    throw new Error("Stream storage is unavailable");
  }
  return postgres(url, { max: 1, idle_timeout: 5 });
}

type Kind = {
  /** 同时在做的单子上限（全站） */
  concurrency: number;
  /** 一单最多做多久，超过当作掉线，放回队列 */
  staleSeconds: number;
  render: (genome: unknown) => Promise<{
    bytes: Uint8Array;
    mime: string;
    embedding?: number[] | null;
  }>;
};

export const KINDS: Record<string, Kind> = {
  image: {
    concurrency: 10,
    staleSeconds: 120,
    render: async (genome) => {
      if (!isLatentGenome(genome)) {
        throw new Error("bad genome");
      }
      return renderLatent(genome, 40_000);
    },
  },
};

/** 每个人同时排着的单子上限；超出的最旧单子让位给新的（新判断更代表他现在）。 */
export const PER_VISITOR_QUEUE = 16;

export async function backlogOf(visitor: string): Promise<number> {
  const sql = db();
  try {
    const [row] = await sql<{ n: number }[]>`
      select count(*)::int n from stream.job
      where visitor = ${visitor} and status in ('queued', 'running')`;
    return row?.n ?? 0;
  } finally {
    await sql.end();
  }
}

/** 该人名下已出好、还没刷到的自己的作品张数。 */
export async function readyOwn(
  visitor: string,
  factory: string
): Promise<number> {
  const sql = db();
  try {
    const [row] = await sql<{ n: number }[]>`
      select count(*)::int n from stream.artifact a join stream.image i on i.artifact_id = a.id
      where a.factory = ${factory} and a.owner = ${visitor}
        and not exists (select 1 from stream.served s where s.visitor = ${visitor} and s.artifact_id = a.id)`;
    return row?.n ?? 0;
  } finally {
    await sql.end();
  }
}

/** 新作品入库并排单（还没出图，也还不给任何人刷）。mine 优先于对照。 */
export async function enqueueBatch(
  visitor: string,
  factory: string,
  items: {
    id: string;
    genome: unknown;
    arm: "mine" | "control";
    maker: string | null;
    parents: string[];
    /** 刚留下的那张的下一代：插到最前面 */
    urgent?: boolean;
  }[],
  kind = "image"
) {
  if (items.length === 0) {
    return;
  }
  // 测试身份（robot-）不排新单，只刷现成的图（老板 2026-12-14 同意的省钱第 1 条：
  // 那天约 37% 的图是测试身份画的）。真要测出图本身，临时设 STREAM_ROBOT_RENDER=1。
  if (visitor.startsWith("robot") && process.env.STREAM_ROBOT_RENDER !== "1") {
    return;
  }
  const sql = db();
  try {
    await sql.begin(async (tx) => {
      await tx`
        insert into stream.artifact (id, factory, genome, parents, owner, arm, maker)
        select x.id, ${factory}, x.genome,
          coalesce((select array_agg(v::uuid) from jsonb_array_elements_text(x.parents) v), '{}'),
          ${visitor}, x.arm, x.maker
        from jsonb_to_recordset(${tx.json(items as unknown as postgres.JSONValue)})
          as x(id uuid, genome jsonb, arm text, maker text, parents jsonb)`;
      await tx`
        insert into stream.job (artifact_id, visitor, kind, priority)
        select x.id, ${visitor}, ${kind},
          case when coalesce(x.urgent, false) then 3 when x.arm = 'mine' then 2 else 0 end
        from jsonb_to_recordset(${tx.json(items as unknown as postgres.JSONValue)})
          as x(id uuid, arm text, urgent boolean)`;
      // 超出上限：他自己最旧、还没开始的单子让位。
      await tx`
        update stream.job set status = 'dropped', finished_at = now()
        where id in (
          select id from stream.job
          where visitor = ${visitor} and status = 'queued'
          order by priority desc, created_at desc
          offset ${PER_VISITOR_QUEUE})`;
    });
  } finally {
    await sql.end();
  }
}

type Claimed = {
  id: string;
  artifact_id: string;
  kind: string;
  attempts: number;
};

async function claim(kind: string, limit: number): Promise<Claimed[]> {
  const spec = KINDS[kind];
  const sql = db();
  try {
    // 掉线的单子放回去，试过三次还不行就放弃。
    await sql`
      update stream.job
      set status = case when attempts >= 2 then 'failed' else 'queued' end,
          attempts = attempts + 1, started_at = null
      where kind = ${kind} and status = 'running'
        and started_at < now() - make_interval(secs => ${spec.staleSeconds})`;
    const [running] = await sql<{ n: number }[]>`
      select count(*)::int n from stream.job where kind = ${kind} and status = 'running'`;
    const room = Math.min(limit, spec.concurrency - (running?.n ?? 0));
    if (room <= 0) {
      return [];
    }
    // 高优先在前；同一优先级里每个人轮流一张，狂刷的人占不满。
    return await sql<Claimed[]>`
      update stream.job j set status = 'running', started_at = now()
      from (
        select id from (
          select id, priority, created_at,
                 row_number() over (partition by visitor, priority order by created_at) as rn
          from stream.job where kind = ${kind} and status = 'queued'
        ) q order by priority desc, rn, created_at limit ${room}
      ) pick
      where j.id = pick.id and j.status = 'queued'
      returning j.id, j.artifact_id, j.kind, j.attempts`;
  } finally {
    await sql.end();
  }
}

async function finish(id: string, ok: boolean, attempts: number) {
  const sql = db();
  try {
    if (ok) {
      await sql`update stream.job set status = 'done', finished_at = now() where id = ${id}`;
    } else {
      await sql`
        update stream.job
        set status = ${attempts >= 2 ? "failed" : "queued"}, attempts = attempts + 1,
            started_at = null, finished_at = case when ${attempts >= 2} then now() end
        where id = ${id}`;
    }
  } finally {
    await sql.end();
  }
}

async function genomeOf(artifactId: string): Promise<unknown> {
  const sql = db();
  try {
    const [row] = await sql<{ genome: unknown }[]>`
      select genome from stream.artifact where id = ${artifactId}`;
    return row?.genome;
  } finally {
    await sql.end();
  }
}

/**
 * 把队列往前推：能领多少领多少，并行做，做完再领，直到没单子或时间到。
 * 任何一次 /next 请求都会在响应之后调它；多个同时跑也安全（领单是原子的，总并发有上限）。
 */
export async function pump(budgetMs = 15_000) {
  // 顺手清一下过期的库存图（偶尔一次，大多数时候什么也没有）。
  if (Math.random() < 0.05) {
    await expireStale().catch(() => 0);
  }
  const until = Date.now() + budgetMs;
  const inFlight = new Set<Promise<void>>();
  const startOne = (job: Claimed) => {
    const run = (async () => {
      try {
        const genome = await genomeOf(job.artifact_id);
        const out = await KINDS[job.kind].render(genome);
        await saveImage(job.artifact_id, out.bytes, out.mime);
        if (out.embedding) {
          await saveEmbedding(job.artifact_id, out.embedding);
        }
        await finish(job.id, true, job.attempts);
      } catch (error) {
        console.error("[stream/queue]", job.id, error);
        await finish(job.id, false, job.attempts);
      }
    })().finally(() => inFlight.delete(run));
    inFlight.add(run);
  };
  while (Date.now() < until) {
    let claimed = 0;
    for (const kind of Object.keys(KINDS)) {
      const jobs = await claim(kind, KINDS[kind].concurrency);
      claimed += jobs.length;
      for (const job of jobs) {
        startOne(job);
      }
    }
    if (claimed === 0 && inFlight.size === 0) {
      // 没有新单时顺手补算旧图的特征（worker 还没升级时这里会安静地失败）。
      await backfillEmbeddings().catch(() => {});
      return;
    }
    // 有单在做时等其中一张做完再看有没有新单；一张都没领到就小睡一下。
    if (inFlight.size > 0) {
      await Promise.race([
        ...inFlight,
        new Promise((r) => setTimeout(r, 1500)),
      ]);
    } else {
      await new Promise((r) => setTimeout(r, 500));
    }
  }
  await Promise.allSettled([...inFlight]);
}

/** 旧图补算特征：队列空闲时每次最多补几张，慢慢补齐。 */
export async function backfillEmbeddings(limit = 6) {
  // GPU 服务升级成能算特征之后，在 Vercel 环境变量里设 STREAM_EMBED=1 才开，免得旧服务白白开机报错。
  if (process.env.STREAM_EMBED !== "1") {
    return;
  }
  const ids = await unembedded(limit);
  await Promise.allSettled(
    ids.map(async (id) => {
      const image = await loadImage(id);
      if (!image) {
        return;
      }
      const vec = await embedImage(image.bytes);
      if (vec) {
        await saveEmbedding(id, vec);
      }
    })
  );
}

/** 他刚留下了一张：他还没开始做的旧单子作废（那是之前的方向），让新线头的下一代先做。 */
export async function dropQueued(
  visitor: string,
  head: string
): Promise<number> {
  const sql = db();
  try {
    // 已经是这张的下一代的单子留着（同一个赞可能随下一次请求又带过来一次）。
    const rows = await sql`
      update stream.job j set status = 'dropped', finished_at = now()
      from stream.artifact a
      where a.id = j.artifact_id and j.visitor = ${visitor} and j.status = 'queued'
        and not (${head}::uuid = any(a.parents))
      returning j.id`;
    return rows.length;
  } finally {
    await sql.end();
  }
}

/** 这张的下一代已经在排队或在做了吗。 */
export async function childrenQueued(
  visitor: string,
  head: string
): Promise<boolean> {
  const sql = db();
  try {
    const [row] = await sql<{ n: number }[]>`
      select count(*)::int n from stream.job j join stream.artifact a on a.id = j.artifact_id
      where j.visitor = ${visitor} and j.status in ('queued', 'running', 'done')
        and ${head}::uuid = any(a.parents)`;
    return (row?.n ?? 0) > 0;
  } finally {
    await sql.end();
  }
}

// ── 异步出图 ────────────────────────────────────────────────
// 我们的队列只管“先画什么”（优先级、每人轮流）；画交给 RunPod 自己的队列，投递就走，
// 不在请求里守着等。画好了 RunPod 回调 /api/stream/done，存图后再投下一批。
// 手里同时投出去的只压这么多：够 RunPod 把机器开满，又不至于把旧方向的单子堆在它那边，
// 他一赞，新方向的单子在我们这边就排到最前面，下一次投递就投出去。

/** 同时投出去（在 RunPod 那边排队或在画）的单子上限。 */
function inflightLimit(): number {
  const n = Number(process.env.STREAM_INFLIGHT ?? 20);
  return Number.isFinite(n) && n > 0 ? n : 20;
}

/** 投出去这么久没回音，当作丢了，重投。 */
const LOST_SECONDS = 360;

export function asyncRender(): boolean {
  return process.env.STREAM_SYNC_RENDER !== "1";
}

/** webhook 的口令：拿出图服务的密钥和单号算出来，不另存一个密钥。几单一起投时用逗号连起来的单号。 */
export function jobToken(jobIds: string): string {
  const key = process.env.RUNPOD_API_KEY?.trim() ?? "";
  return createHash("sha256")
    .update(`${key}:${jobIds}`)
    .digest("hex")
    .slice(0, 32);
}

/** 一次投递里放几张（出图服务一次连着画）。出图服务支持之前设 1。 */
function batchSize(): number {
  const n = Number(process.env.STREAM_BATCH ?? 1);
  return Number.isInteger(n) && n >= 1 && n <= 8 ? n : 1;
}

function publicBase(): string {
  const host =
    process.env.STREAM_PUBLIC_HOST?.trim() ||
    process.env.VERCEL_PROJECT_PRODUCTION_URL?.trim() ||
    "willinglink.com";
  return `https://${host}`;
}

/** 把队列里最该画的单子投给 RunPod，直到手里投出去的到上限。不等画完，一般一秒内返回。 */
export async function dispatch(): Promise<number> {
  await topUpStock().catch((error) => console.error("[stream/stock]", error));
  const sql = db();
  let jobs: {
    id: string;
    artifact_id: string;
    attempts: number;
    genome: unknown;
  }[] = [];
  try {
    // 投出去太久没回音的：放回队列重投，试过三次还不行就放弃。
    await sql`
      update stream.job
      set status = case when attempts >= 2 then 'failed' else 'queued' end,
          attempts = attempts + 1, started_at = null, remote_id = null
      where kind = 'image' and status = 'running'
        and started_at < now() - make_interval(secs => ${LOST_SECONDS})`;
    const [running] = await sql<{ n: number }[]>`
      select count(*)::int n from stream.job where kind = 'image' and status = 'running'`;
    const room = inflightLimit() - (running?.n ?? 0);
    if (room <= 0) {
      return 0;
    }
    // 高优先在前；同一优先级里每个人轮流一张，狂刷的人占不满。
    jobs = await sql<
      { id: string; artifact_id: string; attempts: number; genome: unknown }[]
    >`
      with pick as (
        select id from (
          select id, priority, created_at,
                 row_number() over (partition by visitor, priority order by created_at) as rn
          from stream.job where kind = 'image' and status = 'queued'
        ) q order by priority desc, rn, created_at limit ${room}
      )
      update stream.job j set status = 'running', started_at = now()
      from pick where j.id = pick.id and j.status = 'queued'
      returning j.id, j.artifact_id, j.attempts,
        (select genome from stream.artifact a where a.id = j.artifact_id) as genome`;
  } finally {
    await sql.end();
  }
  const base = publicBase();
  const putBack = async (ids: string[]) => {
    if (ids.length === 0) {
      return;
    }
    const s3 = db();
    try {
      await s3`update stream.job set status = 'queued', started_at = null where id = any(${ids}::uuid[])`;
    } finally {
      await s3.end();
    }
  };
  type J = (typeof jobs)[number];
  // 几单一组一起投，按投递顺序切（高优先的在前面几组，最先投出去）。
  const size = batchSize();
  const groups: J[][] = [];
  for (const job of jobs) {
    if (!isLatentGenome(job.genome)) {
      await finish(job.id, false, job.attempts);
      continue;
    }
    const last = groups.at(-1);
    if (last && last.length < size) {
      last.push(job);
    } else {
      groups.push([job]);
    }
  }
  const submitGroup = async (group: J[]) => {
    const ids = group.map((j) => j.id).join(",");
    const webhook = `${base}/api/stream/done?job=${ids}&t=${jobToken(ids)}`;
    const remote = await submitLatent(
      group.map((j) => j.genome as Parameters<typeof submitLatent>[0][number]),
      webhook
    );
    const s2 = db();
    try {
      await s2`update stream.job set remote_id = ${remote} where id = any(${group.map((j) => j.id)}::uuid[])`;
    } finally {
      await s2.end();
    }
  };
  const failGroup = async (group: J[]) => {
    for (const j of group) {
      await finish(j.id, false, j.attempts);
    }
  };
  // 先投一组试试：RunPod 余额不够（402）或服务暂时不通时，整批原样放回队列，不算失败，
  // 等充值或恢复后下一次投递接着来。
  const [first, ...rest] = groups;
  if (!first) {
    return 0;
  }
  let sent = 0;
  try {
    await submitGroup(first);
    sent = first.length;
  } catch (error) {
    console.error("[stream/dispatch]", first[0].id, error);
    if (
      error instanceof SubmitError &&
      (error.status === 402 || error.status >= 500 || error.status === 429)
    ) {
      await putBack(groups.flat().map((j) => j.id));
      return 0;
    }
    await failGroup(first);
  }
  const results = await Promise.allSettled(rest.map(submitGroup));
  for (const [i, r] of results.entries()) {
    if (r.status === "fulfilled") {
      sent += rest[i].length;
    } else {
      console.error("[stream/dispatch]", rest[i][0].id, r.reason);
      if (r.reason instanceof SubmitError && r.reason.status === 402) {
        await putBack(rest[i].map((j) => j.id));
      } else {
        await failGroup(rest[i]);
      }
    }
  }
  return sent;
}

/** RunPod 画好（或失败）回调：存图、结单。几单一起画的按顺序拆。重复回调无害。 */
export async function completeJobs(
  jobIds: string[],
  ok: boolean,
  output: unknown
): Promise<void> {
  const images = ok
    ? imagesFromOutput(output, jobIds.length)
    : jobIds.map(() => null);
  for (const [i, jobId] of jobIds.entries()) {
    const sql = db();
    let job:
      | { artifact_id: string; attempts: number; status: string; refs: number }
      | undefined;
    try {
      [job] = await sql<
        {
          artifact_id: string;
          attempts: number;
          status: string;
          refs: number;
        }[]
      >`
        select j.artifact_id, j.attempts, j.status,
          coalesce(jsonb_array_length(a.genome->'refs'), 0)::int as refs
        from stream.job j join stream.artifact a on a.id = j.artifact_id
        where j.id = ${jobId}`;
    } finally {
      await sql.end();
    }
    if (!job || job.status === "done") {
      continue;
    }
    const image = images[i];
    // 该用来料图却没用上的（显卡上还是旧版程序）不收，退回去重画。
    if (image && image.refs === job.refs) {
      await saveImage(job.artifact_id, image.bytes, image.mime);
      await finish(jobId, true, job.attempts);
    } else {
      await finish(jobId, false, job.attempts);
    }
  }
}

// ── 公共库存 ────────────────────────────────────────────────
// 新来的人、刷得快的人，不能一下刷到旧图：平时就按全世界的底分预先画好一批新图摆着。
// 库存的单子优先级最低，只用别人用剩的 GPU；画多少有上限，不浪费；三天没人刷的会过期。

export const STOCK_OWNER = "__stock";

function stockTarget(): number {
  // 150 → 60（老板 2026-12-14 同意的省钱第 1 条：少画没人看的图）
  const n = Number(process.env.STREAM_STOCK_TARGET ?? 60);
  return Number.isFinite(n) && n >= 0 ? n : 60;
}

/** 公共库存不够就补一批（排进队列，优先级 0）。 */
export async function topUpStock(): Promise<number> {
  const target = stockTarget();
  if (target === 0) {
    return 0;
  }
  const sql = db();
  let have = 0;
  let queued = 0;
  try {
    // 最近 15 分钟没有真人在刷，就不补：没人看的图不画。
    const [active] = await sql<{ n: number }[]>`
      select count(*)::int n from stream.served
      where created_at > now() - interval '15 minutes'
        and visitor not like 'robot%' and visitor <> ${STOCK_OWNER}`;
    if ((active?.n ?? 0) === 0) {
      return 0;
    }
    // 好几张图同时画完时，回调会同时来补库存，各补一批就超过排队上限、互相挤掉（白建单）。
    // 20 秒内补过就不再补。
    const [recent] = await sql<{ n: number }[]>`
      select count(*)::int n from stream.job
      where visitor = ${STOCK_OWNER} and created_at > now() - interval '20 seconds'`;
    if ((recent?.n ?? 0) > 0) {
      return 0;
    }
    // 库存 = 还在排队/在画的，加上画好了、24 小时内、被刷到不到 3 次的。
    const [row] = await sql<{ n: number }[]>`
      select (
        (select count(*) from stream.job where visitor = ${STOCK_OWNER} and status in ('queued', 'running'))
        + (select count(*) from stream.artifact a
           where a.owner = ${STOCK_OWNER} and a.created_at > now() - interval '1 day'
             and a.created_at > ${SOURCE_SINCE}::timestamptz
             and exists (select 1 from stream.image i where i.artifact_id = a.id)
             and (select count(*) from stream.served s where s.artifact_id = a.id) < 3)
      )::int as n`;
    have = row?.n ?? 0;
    const [q] = await sql<{ n: number }[]>`
      select count(*)::int n from stream.job where visitor = ${STOCK_OWNER} and status = 'queued'`;
    queued = q?.n ?? 0;
  } finally {
    await sql.end();
  }
  // 一次最多补到排队上限，超出的会被挤掉。
  const need = Math.min(PER_VISITOR_QUEUE - queued, target - have);
  if (need <= 0) {
    return 0;
  }
  const items = Array.from({ length: need }, () => ({
    id: randomUUID(),
    genome: freshLatent(Math.random) as unknown,
    arm: "control" as const,
    maker: null,
    parents: [] as string[],
  }));
  await enqueueBatch(STOCK_OWNER, LATENT_FACTORY, items);
  return need;
}
