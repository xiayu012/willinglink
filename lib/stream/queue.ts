import "server-only";

// 生产队列：刷和生成分开。浏览器只从「已经出好的作品」里取（shelfFor），
// 判断只负责往队列里排单（enqueueBatch），这里按类型、公平地把单子做掉。
// 以后加更重的东西（精美图、视频）= 在 KINDS 里加一种，前台一行不用改。

import postgres from "postgres";
import { isLatentGenome } from "./latent/genome";
import { embedImage, renderLatent } from "./latent/render";
import {
  expireStale,
  loadImage,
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
  render: (
    genome: unknown
  ) => Promise<{ bytes: Uint8Array; mime: string; embedding?: number[] | null }>;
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
      await backfillEmbeddings().catch(() => undefined);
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
export async function dropQueued(visitor: string, head: string): Promise<number> {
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
export async function childrenQueued(visitor: string, head: string): Promise<boolean> {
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
