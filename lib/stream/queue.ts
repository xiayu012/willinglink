import "server-only";

// 生产队列：刷和生成分开。浏览器只从「已经出好的作品」里取（shelfFor），
// 判断只负责往队列里排单（enqueueBatch），这里按类型、公平地把单子做掉。
// 每个工厂有自己的一条道，交给谁做写在它自己的登记里（record/workflows.ts），这里不认识任何具体工厂。

import { createHash, randomUUID } from "node:crypto";
import postgres from "postgres";
import { freshLatent, LATENT_FACTORY } from "./latent/genome";
import { lookLater } from "./moderate/look";
import { imagesToday, SOURCE_SINCE, saveImage } from "./recipe/store";
import { describeWork } from "./record";
import { type Maker, SubmitError } from "./record/format";
import { WORKFLOWS } from "./record/workflows";

function db() {
  const url = process.env.POSTGRES_URL?.trim();
  if (!url) {
    throw new Error("Stream storage is unavailable");
  }
  return postgres(url, { max: 1, idle_timeout: 5 });
}

/** 每条道和它的生产入口，照登记的顺序。 */
async function lanes(): Promise<{ lane: string; maker: Maker }[]> {
  const all = Object.values(WORKFLOWS).flatMap((w) => (w.make ? [w.make] : []));
  return await Promise.all(
    all.map(async ({ lane, maker }) => ({ lane, maker: await maker() }))
  );
}

/** 这个工厂今天还能做几件。没登记、没配好的是 0。 */
export async function roomFor(factory: string): Promise<number> {
  const maker = await WORKFLOWS[factory]?.make?.maker();
  return maker?.ready()
    ? Math.max(0, maker.dailyCap() - (await imagesToday(factory)).planned)
    : 0;
}

/** 每个人同时排着的单子上限；超出的最旧单子让位给新的（新判断更代表他现在）。 */
export const PER_VISITOR_QUEUE = 16;
/** 库存一次能排多少：他快的时候一分钟刷四十张，20 秒补一次，得跟得上。 */
const STOCK_QUEUE = 40;
const queueLimit = (visitor: string) =>
  visitor === STOCK_OWNER ? STOCK_QUEUE : PER_VISITOR_QUEUE;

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

/** 新作品的通用生产记录（record/README.md）。写不出来也不耽误出图；STREAM_RECORD=0 就不写。 */
function recordFor(
  factory: string,
  item: { id: string; genome: unknown; parents: string[]; asked?: boolean }
) {
  if (process.env.STREAM_RECORD === "0") {
    return null;
  }
  const about = item.parents.length > 0 ? "this" : "new";
  try {
    return describeWork({
      id: item.id,
      factory,
      genome: item.genome,
      parents: item.parents,
      about: item.asked ? about : null,
    });
  } catch (error) {
    console.error("[stream/record]", item.id, error);
    return null;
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
    /** 场记板点名要的，他在等：排在所有单子前面 */
    asked?: boolean;
  }[]
) {
  if (items.length === 0) {
    return;
  }
  const lane = WORKFLOWS[factory]?.make?.lane;
  if (!lane) {
    throw new Error(`nothing makes ${factory}`);
  }
  // 测试身份（robot-）不排新单，只刷现成的图（老板 2026-12-14 同意的省钱第 1 条：
  // 那天约 37% 的图是测试身份画的）。真要测出图本身，临时设 STREAM_ROBOT_RENDER=1。
  if (visitor.startsWith("robot") && process.env.STREAM_ROBOT_RENDER !== "1") {
    return;
  }
  const rows = items.map((item) => ({
    ...item,
    record: recordFor(factory, item),
  }));
  const sql = db();
  try {
    await sql.begin(async (tx) => {
      await tx`
        insert into stream.artifact (id, factory, genome, parents, owner, arm, maker, record)
        select x.id, ${factory}, x.genome,
          coalesce((select array_agg(v::uuid) from jsonb_array_elements_text(x.parents) v), '{}'),
          ${visitor}, x.arm, x.maker, nullif(x.record, 'null'::jsonb)
        from jsonb_to_recordset(${tx.json(rows as unknown as postgres.JSONValue)})
          as x(id uuid, genome jsonb, arm text, maker text, parents jsonb, record jsonb)`;
      await tx`
        insert into stream.job (artifact_id, visitor, kind, priority)
        select x.id, ${visitor}, ${lane},
          case when coalesce(x.asked, false) then 4 when coalesce(x.urgent, false) then 3 when x.arm = 'mine' then 2 else 0 end
        from jsonb_to_recordset(${tx.json(items as unknown as postgres.JSONValue)})
          as x(id uuid, arm text, urgent boolean, asked boolean)`;
      // 超出上限：他自己最旧、还没开始的单子让位。
      await tx`
        update stream.job set status = 'dropped', finished_at = now()
        where id in (
          select id from stream.job
          where visitor = ${visitor} and status = 'queued'
          order by priority desc, created_at desc
          offset ${queueLimit(visitor)})`;
    });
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

// ── 投递 ────────────────────────────────────────────────
// 我们的队列只管“先做什么”（优先级、每人轮流）；做交给各工厂自己的服务，投递就走，
// 不在请求里守着等。做好了对方回调 /api/stream/done，存好后再投下一批。
// 手里同时投出去的有上限：他一赞，新方向的单子在我们这边就排到最前面，下一次投递就投出去。

/** 投出去这么久没回音，当作丢了，重投。 */
const LOST_SECONDS = 360;

/** webhook 的口令：拿出图服务的密钥和单号算出来，不另存一个密钥。几单一起投时用逗号连起来的单号。 */
function tokenFor(key: string, jobIds: string): string {
  return createHash("sha256").update(`${key}:${jobIds}`).digest("hex").slice(0, 32);
}

/** Accept callbacks already in flight from RunPod and new SpicyAPI callbacks. */
export function jobTokens(jobIds: string): string[] {
  return [...new Set([process.env.RUNPOD_API_KEY?.trim(), process.env.SPICY_API_KEY?.trim()]
    .filter((key): key is string => Boolean(key)).map((key) => tokenFor(key, jobIds)))];
}

export function jobToken(jobIds: string): string {
  const key = process.env.RUNPOD_API_KEY?.trim() || process.env.SPICY_API_KEY?.trim() || "";
  return tokenFor(key, jobIds);
}

function publicBase(): string {
  const host =
    process.env.STREAM_PUBLIC_HOST?.trim() ||
    process.env.VERCEL_PROJECT_PRODUCTION_URL?.trim() ||
    "willinglink.com";
  return `https://${host}`;
}

/** 每条道各投各的：一条道出问题，不耽误别的道。 */
export async function dispatch(): Promise<number> {
  await topUpStock().catch((error) => console.error("[stream/stock]", error));
  const sent = await Promise.all(
    (await lanes())
      .filter(({ maker }) => maker.ready())
      .map(({ lane, maker }) =>
        dispatchLane(lane, maker).catch((error) => {
          console.error("[stream/dispatch]", lane, error);
          return 0;
        })
      )
  );
  return sent.reduce((a, b) => a + b, 0);
}

/** 把这条道里最该做的单子投出去，直到手里投出去的到上限。不等做完，一般一秒内返回。 */
async function dispatchLane(lane: string, maker: Maker): Promise<number> {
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
      where kind = ${lane} and status = 'running'
        and started_at < now() - make_interval(secs => ${maker.lostSeconds?.() ?? LOST_SECONDS})`;
    const [running] = await sql<{ n: number }[]>`
      select count(*)::int n from stream.job where kind = ${lane} and status = 'running'`;
    const room = maker.inflight() - (running?.n ?? 0);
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
          from stream.job where kind = ${lane} and status = 'queued'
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
  const size = maker.batch?.() ?? 1;
  const groups: J[][] = [];
  for (const job of jobs) {
    if (!maker.accepts(job.genome)) {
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
    if (!maker.submit) {
      // 当场就能做好的，不用等回调。
      for (const job of group) {
        const made = await maker.make?.(job.genome);
        await keep(job, made ?? null);
      }
      return;
    }
    const ids = group.map((j) => j.id).join(",");
    const webhook = `${base}/api/stream/done?job=${ids}&t=${jobToken(ids)}`;
    const remote = await maker.submit(
      group.map((j) => j.genome),
      webhook,
      { jobIds: group.map((j) => j.id), attempt: Math.max(...group.map((j) => j.attempts)) }
    );
    const s2 = db();
    try {
      await s2`update stream.job set remote_id = ${remote} where id = any(${group.map((j) => j.id)}::uuid[])`;
    } finally {
      await s2.end();
    }
  };
  const failGroup = async (group: J[], terminal = false) => {
    for (const j of group) {
      await finish(j.id, false, terminal ? 2 : j.attempts);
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
    await failGroup(first, error instanceof SubmitError && error.status === 422);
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
        await failGroup(
          rest[i],
          r.reason instanceof SubmitError && r.reason.status === 422
        );
      }
    }
  }
  return sent;
}

/** 做好的存起来、结单；没做好的退回去重做。 */
async function keep(
  job: { id: string; artifact_id: string; attempts: number },
  made: { bytes: Uint8Array; mime: string } | null
) {
  const saved =
    made !== null &&
    (await saveImage(job.artifact_id, made.bytes, made.mime).then(
      () => true,
      (error) => {
        console.error("[stream/save]", job.id, error);
        return false;
      }
    ));
  await finish(job.id, saved, job.attempts);
  if (saved) {
    lookLater(job.artifact_id, made.bytes);
  }
}

/** 做好（或失败）的回调：存好、结单。几单一起做的按顺序拆。重复回调无害。 */
export async function completeJobs(
  jobIds: string[],
  ok: boolean,
  output: unknown
): Promise<void> {
  type Row = {
    id: string;
    artifact_id: string;
    attempts: number;
    status: string;
    kind: string;
    genome: unknown;
  };
  const sql = db();
  let rows: Row[];
  try {
    rows = await sql<Row[]>`
      select j.id::text, j.artifact_id, j.attempts, j.status, j.kind, a.genome
      from stream.job j join stream.artifact a on a.id = j.artifact_id
      where j.id = any(${jobIds}::uuid[])`;
  } finally {
    await sql.end();
  }
  // 一次投递里的单子都来自同一条道；结果的顺序就是单号的顺序，少一单就对不上，宁可重做。
  const jobs = jobIds.map((id) => rows.find((r) => r.id === id));
  const whole = jobs.every((j) => j !== undefined);
  const maker = (await lanes()).find((l) => l.lane === jobs[0]?.kind)?.maker;
  const made =
    (ok &&
      whole &&
      maker?.collect?.(
        output,
        jobs.map((j) => j?.genome)
      )) ||
    [];
  for (const [i, job] of jobs.entries()) {
    if (job && job.status !== "done") {
      await keep(job, made[i] ?? null);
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
  const maker = await WORKFLOWS[LATENT_FACTORY].make?.maker();
  if (target === 0 || !maker?.ready()) {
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
    // 库存够不够，要看正在刷的人还有多少张没见过，不是池子里一共有多少张：
    // 以前按总数算，他刷过的也算库存，于是“库存是满的”、一张不补，他那边却早就刷完了（2026-12-15）。
    // 几个人同时在刷，按最缺的那个人算。再加上排队和在画的。
    const [row] = await sql<{ n: number }[]>`
      with viewer as (
        select visitor from stream.served
        where created_at > now() - interval '15 minutes'
          and visitor not like 'robot%' and visitor <> ${STOCK_OWNER}
        group by visitor order by max(created_at) desc limit 10),
      stock as (
        select a.id from stream.artifact a join stream.image i on i.artifact_id = a.id
        where a.owner = ${STOCK_OWNER} and a.created_at > ${SOURCE_SINCE}::timestamptz
          and a.created_at > now() - interval '3 days')
      select (
        (select count(*) from stream.job where visitor = ${STOCK_OWNER} and status in ('queued', 'running'))
        + coalesce((select min(n) from (
            select (select count(*) from stock where not exists (
              select 1 from stream.served s where s.visitor = v.visitor and s.artifact_id = stock.id)) as n
            from viewer v) unseen), 0))::int as n`;
    have = row?.n ?? 0;
    const [q] = await sql<{ n: number }[]>`
      select count(*)::int n from stream.job where visitor = ${STOCK_OWNER} and status = 'queued'`;
    queued = q?.n ?? 0;
  } finally {
    await sql.end();
  }
  // 一次最多补到排队上限，超出的会被挤掉。
  const need = Math.min(queueLimit(STOCK_OWNER) - queued, target - have);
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
