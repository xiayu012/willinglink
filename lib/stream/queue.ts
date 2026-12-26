import "server-only";

// 生产队列：刷和生成分开。浏览器只从「已经出好的作品」里取（shelfFor），
// 判断只负责往队列里排单（enqueueBatch），这里按类型、公平地把单子做掉。
// 每个工厂有自己的一条道，交给谁做写在它自己的登记里（record/workflows.ts），这里不认识任何具体工厂。

import { createHash } from "node:crypto";
import postgres from "postgres";
import { settleScene } from "./credit";
import { lookLater } from "./moderate/look";
import { hostDraft } from "./recipe/image-host";
import { imagesToday, saveImage } from "./recipe/store";
import { describeWork } from "./record";
import { type Made, type Maker, SubmitError } from "./record/format";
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
/** 老板批量导入的提示词排单用这个身份：一张不丢，每天按出图额度慢慢画（../produce/import.ts） */
export const IMPORT_OWNER = "__import";
const queueLimit = (visitor: string) =>
  visitor === IMPORT_OWNER
    ? Number.POSITIVE_INFINITY
    : visitor === STOCK_OWNER
      ? STOCK_QUEUE
      : PER_VISITOR_QUEUE;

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
      // 超出上限：他自己最旧、还没开始的单子让位。导入的单子不设上限，一张不丢。
      if (Number.isFinite(queueLimit(visitor))) {
        await tx`
          update stream.job set status = 'dropped', finished_at = now()
          where id in (
            select id from stream.job
            where visitor = ${visitor} and status = 'queued'
            order by priority desc, created_at desc
            offset ${queueLimit(visitor)})`;
      }
    });
  } finally {
    await sql.end();
  }
}

async function finish(
  id: string,
  ok: boolean,
  attempts: number,
  timing?: Timing,
  /** 没做成时为什么（给批量出图网页看，人话） */
  why?: string
) {
  const sql = db();
  try {
    if (ok) {
      await sql`update stream.job set status = 'done', finished_at = now(),
        exec_ms = ${timing?.execMs ?? null}, delay_ms = ${timing?.delayMs ?? null}
        where id = ${id}`;
    } else {
      await sql`
        update stream.job
        set status = ${attempts >= 2 ? "failed" : "queued"}, attempts = attempts + 1,
            started_at = null, finished_at = case when ${attempts >= 2} then now() end,
            error = ${why?.slice(0, 300) ?? null}
        where id = ${id}`;
    }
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
export function jobToken(jobIds: string): string {
  const key = process.env.RUNPOD_API_KEY?.trim() ?? "";
  return createHash("sha256")
    .update(`${key}:${jobIds}`)
    .digest("hex")
    .slice(0, 32);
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
    const [running] = await sql<
      { n: number; today: number; imports: number }[]
    >`
      select count(*) filter (where status = 'running')::int n,
        count(*) filter (where status = 'running' and visitor = ${IMPORT_OWNER})::int imports,
        count(*) filter (where status = 'done' and finished_at > now() - interval '1 day')::int today
      from stream.job where kind = ${lane}`;
    // 每天的出图额度在这里真的卡住（以前只在场记板下单时看）：画过的加上正在画的，到顶就不再投，
    // 排着的等明天（每小时的定时任务会来接着投，没人刷也照样跑）。
    const budget = maker.dailyCap() - (running?.today ?? 0) - (running?.n ?? 0);
    const slots = await maker.inflight();
    const room = Math.min(slots - (running?.n ?? 0), budget);
    if (room <= 0) {
      return 0;
    }
    // 批量导入最多占 slots - 1 台（只有一台时可以占），场记板的人来了总有一台空着先给他
    const importRoom = Math.max(1, slots - 1) - (running?.imports ?? 0);
    const gpu = (await maker.gpu?.()) ?? null;
    // 高优先在前；同一优先级里每个人轮流一张，狂刷的人占不满。
    jobs = await sql<
      { id: string; artifact_id: string; attempts: number; genome: unknown }[]
    >`
      with pick as (
        select id from (
          select id, visitor, priority, created_at, rn,
                 -- 批量导入的单子按顺序数，只取得下 importRoom 张
                 row_number() over (partition by visitor = ${IMPORT_OWNER} order by priority desc, rn, created_at) as k
          from (
            select id, visitor, priority, created_at,
                   row_number() over (partition by visitor, priority order by created_at) as rn
            from stream.job where kind = ${lane} and status = 'queued'
          ) q0
        ) q where visitor <> ${IMPORT_OWNER} or k <= ${Math.max(0, importRoom)}
        order by priority desc, rn, created_at limit ${room}
      )
      update stream.job j set status = 'running', started_at = now(), gpu = ${gpu}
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
      await finish(job.id, false, 2, undefined, "工作流不认这份配方");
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
      webhook
    );
    const s2 = db();
    try {
      await s2`update stream.job set remote_id = ${remote} where id = any(${group.map((j) => j.id)}::uuid[])`;
    } finally {
      await s2.end();
    }
  };
  const failGroup = async (group: J[], error: unknown) => {
    const why =
      error instanceof SubmitError
        ? `派给 RunPod 被拒（${error.status}）`
        : `派给 RunPod 出错：${String((error as Error)?.message ?? error).slice(0, 120)}`;
    for (const j of group) {
      await finish(j.id, false, j.attempts, undefined, why);
    }
  };
  // RunPod 余额不够、服务暂时不通：单子放回去，原因记下来给批量出图网页看
  const noteRefusal = async (status: number) => {
    const s3 = db();
    try {
      await s3`insert into stream.setting (key, value)
        values ('comfy_refusal', ${s3.json({ status, at: new Date().toISOString() })})
        on conflict (key) do update set value = excluded.value, updated_at = now()`;
    } catch {
      // 记不下来不耽误
    } finally {
      await s3.end();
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
      await noteRefusal(error.status);
      return 0;
    }
    await failGroup(first, error);
  }
  const results = await Promise.allSettled(rest.map(submitGroup));
  for (const [i, r] of results.entries()) {
    if (r.status === "fulfilled") {
      sent += rest[i].length;
    } else {
      console.error("[stream/dispatch]", rest[i][0].id, r.reason);
      if (r.reason instanceof SubmitError && r.reason.status === 402) {
        await putBack(rest[i].map((j) => j.id));
        await noteRefusal(402);
      } else {
        await failGroup(rest[i], r.reason);
      }
    }
  }
  return sent;
}

/** 做好的存起来、结单；没做好的退回去重做。 */
async function keep(
  job: { id: string; artifact_id: string; attempts: number },
  made: Made | null,
  timing?: Timing
) {
  // 底稿先存好再结单：一结单他就可能接着改。存不下来不耽误，下次从头画
  if (made?.draft) {
    await hostDraft(job.artifact_id, made.draft.bytes, made.draft.mime).catch(
      (error) => console.error("[stream/draft]", job.id, error)
    );
  }
  const saved =
    made !== null &&
    (await saveImage(job.artifact_id, made.bytes, made.mime).then(
      () => true,
      (error) => {
        console.error("[stream/save]", job.id, error);
        return false;
      }
    ));
  await finish(
    job.id,
    saved,
    job.attempts,
    timing,
    made === null ? (timing?.why ?? "RunPod 没交回图") : "存图失败"
  );
  if (saved) {
    // 场记板从他钱包出的那几分钱，画成了、看图检查也没当场撤下，才收（credit/README.md）
    lookLater(job.artifact_id, made.bytes, () =>
      settleScene(job.artifact_id).catch((error) =>
        console.error("[stream/settle]", job.artifact_id, (error as Error).name)
      )
    );
  }
}

/** 做好（或失败）的回调：存好、结单。几单一起做的按顺序拆。重复回调无害。 */
/** RunPod 回调里带的：真画了多久、排队加开机多久（毫秒）。几单一起画时按单数平摊。 */
export type Timing = { execMs?: number; delayMs?: number; why?: string };

export async function completeJobs(
  jobIds: string[],
  ok: boolean,
  output: unknown,
  timing?: Timing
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
      await keep(
        job,
        made[i] ?? null,
        timing && {
          execMs: timing.execMs && Math.round(timing.execMs / jobs.length),
          delayMs: timing.delayMs,
          why: timing.why,
        }
      );
    }
  }
}

// ── 公共库存 ────────────────────────────────────────────────
// 以前没人留下图时会按全世界的底分自动补一批新图（topUpStock）。老板 2026-12-22：再也不要自动生成，
// 代码撤掉了。批量导入的提示词（../produce/import.ts）还用这个身份排单。

export const STOCK_OWNER = "__stock";
