import "server-only";

// 存储：作品（配方原样存）、给谁看过（served）、判断。表见
// lib/db/migrations/manual/stream-evolve.sql 和 stream-recipe.sql。

import { randomUUID } from "node:crypto";
import postgres from "postgres";
import type { Planned, PoolItem } from "./produce";
import type { Arm, Judged, Judgment } from "./value";

function db() {
  const url = process.env.POSTGRES_URL?.trim();
  if (!url) {
    throw new Error("Stream storage is unavailable");
  }
  return postgres(url, { max: 1, idle_timeout: 5 });
}

export async function recordJudgments(visitor: string, judgments: Judgment[]) {
  if (judgments.length === 0) {
    return;
  }
  const sql = db();
  try {
    const rows = judgments.map((j) => ({
      visitor,
      artifact_id: j.artifactId,
      dwell_ms: Math.round(j.dwellMs),
      velocity: j.velocity ?? 0,
      liked: Boolean(j.liked),
      saved: Boolean(j.saved),
      shared: Boolean(j.shared),
      revisited: Boolean(j.revisited),
      captured: Boolean(j.captured),
    }));
    // 只接受确实给这个人看过的作品，别人伪造不了别人的判断。
    const ids = [...new Set(rows.map((r) => r.artifact_id))];
    const served = await sql<{ artifact_id: string }[]>`
      select artifact_id from stream.served
      where visitor = ${visitor} and artifact_id = any(${ids}::uuid[])`;
    const ok = new Set(served.map((r) => r.artifact_id));
    const valid = rows.filter((r) => ok.has(r.artifact_id));
    if (valid.length > 0) {
      await sql`
        insert into stream.judgment ${sql(valid, "visitor", "artifact_id", "dwell_ms", "velocity", "liked", "saved", "shared", "revisited", "captured")}`;
    }
  } finally {
    await sql.end();
  }
}

/**
 * 提示词来源换成 Midjourney「作者放大过的」那批（老板 2026-12-15：“走b。不走a”）的时间。
 * 在这之前画的图出自旧来源：不再拿来往下造，推荐里只在新图不够时才拿来垫底，不让信息流断。
 */
export const SOURCE_SINCE = "2026-12-15T05:27:00Z";

/** 这个人最近的判断，连同作品配方和给他看时的身份（记料账用）。按时间从旧到新。 */
export async function recentJudged<G>(
  visitor: string,
  limit = 2000,
  /** 只要新来源的作品（生产用：旧来源的图不再往下造） */
  newSourceOnly = false
): Promise<Judged<G>[]> {
  const sql = db();
  try {
    const rows = await sql<
      {
        artifact_id: string;
        dwell_ms: number;
        velocity: number;
        liked: boolean;
        saved: boolean;
        shared: boolean;
        revisited: boolean;
        captured: boolean;
        genome: G;
        arm: Arm;
        own: boolean;
      }[]
    >`
      select j.artifact_id, j.dwell_ms, j.velocity, j.liked, j.saved, j.shared, j.revisited,
             j.captured, a.genome, s.arm, (a.owner = j.visitor) as own
      from stream.judgment j
      join stream.served s on s.visitor = j.visitor and s.artifact_id = j.artifact_id
      join stream.artifact a on a.id = j.artifact_id
      where j.visitor = ${visitor}
        and (not ${newSourceOnly} or a.created_at > ${SOURCE_SINCE}::timestamptz)
      order by j.created_at desc limit ${limit}`;
    return rows.reverse().map((r) => ({
      artifactId: r.artifact_id,
      dwellMs: r.dwell_ms,
      velocity: r.velocity,
      liked: r.liked,
      saved: r.saved,
      shared: r.shared,
      revisited: r.revisited,
      captured: r.captured,
      genome: r.genome,
      arm: r.arm,
      own: r.own,
    }));
  } finally {
    await sql.end();
  }
}

/** 公共池里别人造的、还没给这个人看过的作品（最近 limit 件）。 */
export async function poolFor<G>(
  visitor: string,
  factory: string,
  limit = 500,
  /** 只要已经出好图的（生产队列里还没做的不算） */
  renderedOnly = false
): Promise<PoolItem<G>[]> {
  const sql = db();
  try {
    const rows = await sql<{ id: string; genome: G; maker: string }[]>`
      select a.id, a.genome, a.maker
      from stream.artifact a
      where a.created_at > ${SOURCE_SINCE}::timestamptz and a.maker is not null and a.maker <> ${visitor} and a.factory = ${factory}
        and a.maker not like 'robot%' and a.maker not like 'claude-%'
        and (${factory} <> 'latent-v1' or a.genome::text not like '%Vertical 9:16 composition%')
        and (not ${renderedOnly} or exists (select 1 from stream.image i where i.artifact_id = a.id))
        and not exists (
          select 1 from stream.served s where s.visitor = ${visitor} and s.artifact_id = a.id)
      order by a.created_at desc limit ${limit}`;
    return rows.map((r) => ({
      artifactId: r.id,
      genome: r.genome,
      maker: r.maker,
    }));
  } finally {
    await sql.end();
  }
}

/**
 * 已经出好图、这个人还没真看过的作品（刚进网站时先放这些，不用等 GPU 冷启动）。
 * 包括上次发给他但图出好时他已经离开的；最近出的在前。
 */
export async function readyFor<G>(
  visitor: string,
  factory: string,
  limit: number
): Promise<{ artifactId: string; genome: G; maker: string | null }[]> {
  const sql = db();
  try {
    const rows = await sql<{ id: string; genome: G; maker: string | null }[]>`
      select a.id, a.genome, a.maker
      from stream.artifact a join stream.image i on i.artifact_id = a.id
      where a.factory = ${factory}
        -- 他真看过（留下过判断）的不再放。
        and not exists (
          select 1 from stream.judgment j where j.visitor = ${visitor} and j.artifact_id = a.id)
        and (
          -- 上次发给他、出好图时他已经走了、其实没看到的（多半是照他口味造的，最该先放）；
          exists (select 1 from stream.served s where s.visitor = ${visitor} and s.artifact_id = a.id)
          -- 或者别人那里出好、从没给过他的。
          or ((a.maker is null or a.maker <> ${visitor}) and a.owner <> ${visitor})
        )
      order by i.created_at desc limit ${limit}`;
    return rows.map((r) => ({
      artifactId: r.id,
      genome: r.genome,
      maker: r.maker,
    }));
  } finally {
    await sql.end();
  }
}

/** 把一批存下：新造的作品入库（mine 的摆进公共池），再记下这一批给他看过。返回顺序与 planned 一致。 */
export async function saveBatch<G>(
  visitor: string,
  factory: string,
  planned: Planned<G>[],
  /** 工厂的 claim：新作品有了 id 后登记它身上有身份的料（比如角色） */
  claim?: (genome: G, artifactId: string) => G
): Promise<{ id: string; genome: G }[]> {
  const sql = db();
  try {
    const items = planned.map((p) => {
      if (p.source === "pool") {
        return {
          id: p.artifactId,
          genome: p.genome,
          arm: p.arm,
          fresh: false,
          parents: [] as string[],
        };
      }
      const id = randomUUID();
      const genome = claim ? claim(p.genome, id) : p.genome;
      return { id, genome, arm: p.arm, fresh: true, parents: p.parents ?? [] };
    });
    const fresh = items
      .filter((i) => i.fresh)
      .map((i) => ({
        id: i.id,
        genome: i.genome,
        arm: i.arm,
        maker: i.arm === "mine" ? visitor : null,
        parents: i.parents,
      }));
    const served = items.map((i) => ({ artifact_id: i.id, arm: i.arm }));
    await sql.begin(async (tx) => {
      if (fresh.length > 0) {
        await tx`
          insert into stream.artifact (id, factory, genome, parents, owner, arm, maker)
          select x.id, ${factory}, x.genome,
            coalesce((select array_agg(v::uuid) from jsonb_array_elements_text(x.parents) v), '{}'),
            ${visitor}, x.arm, x.maker
          from jsonb_to_recordset(${tx.json(fresh as unknown as postgres.JSONValue)})
            as x(id uuid, genome jsonb, arm text, maker text, parents jsonb)`;
      }
      await tx`
        insert into stream.served (visitor, artifact_id, arm)
        select ${visitor}, x.artifact_id, x.arm
        from jsonb_to_recordset(${tx.json(served as unknown as postgres.JSONValue)})
          as x(artifact_id uuid, arm text)
        on conflict do nothing`;
    });
    return items.map((i) => ({ id: i.id, genome: i.genome }));
  } finally {
    await sql.end();
  }
}

/** 今天给这个人生产了几张，防止被刷爆。 */
export async function producedToday(visitor: string): Promise<number> {
  const sql = db();
  try {
    const [row] = await sql<{ n: number }[]>`
      select count(*)::int as n from stream.served
      where visitor = ${visitor} and created_at > now() - interval '1 day'`;
    return row?.n ?? 0;
  } finally {
    await sql.end();
  }
}

export type LabRow = {
  visitor: string;
  arm: Arm;
  maker: string | null;
  dwell_ms: number;
  liked: boolean;
  saved: boolean;
  shared: boolean;
  revisited: boolean;
  captured: boolean;
  artifact_id: string;
  created_at: Date;
};

/** 面板用：每个人按时间排好的全部判断，连同给他看时的身份和作品是谁的判断造的。 */
export async function labRows(): Promise<LabRow[]> {
  const sql = db();
  try {
    return await sql<LabRow[]>`
      select j.visitor, s.arm, a.maker, j.dwell_ms, j.liked, j.saved, j.shared, j.revisited, j.captured,
             j.artifact_id, j.created_at
      from stream.judgment j
      join stream.served s on s.visitor = j.visitor and s.artifact_id = j.artifact_id
      join stream.artifact a on a.id = j.artifact_id
      where j.created_at > now() - interval '60 days'
      order by j.visitor, j.created_at`;
  } finally {
    await sql.end();
  }
}

// ---------- 真图（提示词工厂出的图，存库，按作品编号取） ----------

export async function loadImage(
  artifactId: string
): Promise<{ bytes: Uint8Array; mime: string } | null> {
  const sql = db();
  try {
    const [row] = await sql<{ bytes: Uint8Array; mime: string }[]>`
      select bytes, mime from stream.image where artifact_id = ${artifactId}`;
    return row ?? null;
  } finally {
    await sql.end();
  }
}

export async function loadArtifact(
  artifactId: string
): Promise<{ factory: string; genome: unknown } | null> {
  const sql = db();
  try {
    const [row] = await sql<{ factory: string; genome: unknown }[]>`
      select factory, genome from stream.artifact where id = ${artifactId}`;
    return row ?? null;
  } finally {
    await sql.end();
  }
}

export async function saveImage(
  artifactId: string,
  bytes: Uint8Array,
  mime: string
) {
  const sql = db();
  try {
    await sql`
      insert into stream.image (artifact_id, bytes, mime)
      values (${artifactId}, ${bytes}, ${mime})
      on conflict (artifact_id) do nothing`;
  } finally {
    await sql.end();
  }
}

/** 今天已经出了几张真图 / 已经安排了几张（提示词工厂的新作品）。 */
export async function imagesToday(factory: string): Promise<{
  rendered: number;
  planned: number;
}> {
  const sql = db();
  try {
    const [row] = await sql<{ rendered: number; planned: number }[]>`
      select
        (select count(*)::int from stream.image i join stream.artifact a on a.id = i.artifact_id
           where a.factory = ${factory} and i.created_at > now() - interval '1 day') as rendered,
        -- 安排了的 = 24 小时内真画了的 + 正在排队 / 在画的（作废、失败的单子没花钱，不算）
        ((select count(*)::int from stream.image i join stream.artifact a on a.id = i.artifact_id
           where a.factory = ${factory} and i.created_at > now() - interval '1 day')
         + (select count(*)::int from stream.job j join stream.artifact a on a.id = j.artifact_id
           where a.factory = ${factory} and j.status in ('queued', 'running'))) as planned`;
    return row ?? { rendered: 0, planned: 0 };
  } finally {
    await sql.end();
  }
}

/**
 * 可刷的架子：已经出好图、他还没真看过也最近没发给他的作品。
 * 自己的（照他的判断造出来的孩子）排最前，别人的随机排在后面。
 */
export async function shelfFor<G>(
  visitor: string,
  factory: string,
  limit: number,
  /** 宽松：库存吃紧时（刚进来没图可放），旧图和刚发过的也行，只要他没判断过 */
  relaxed = false
): Promise<
  {
    artifactId: string;
    genome: G;
    arm: Arm;
    maker: string | null;
    own: boolean;
    /** 旧来源画的，只拿来垫底 */
    oldSource: boolean;
  }[]
> {
  if (limit <= 0) {
    return [];
  }
  const sql = db();
  try {
    const rows = await sql<
      {
        id: string;
        genome: G;
        arm: string;
        maker: string | null;
        own: boolean;
        old_source: boolean;
      }[]
    >`
      select a.id, a.genome, a.arm, a.maker, (a.owner = ${visitor}) as own,
        (a.created_at <= ${SOURCE_SINCE}::timestamptz) as old_source
      from stream.artifact a join stream.image i on i.artifact_id = a.id
      where a.factory = ${factory}
        -- 真实提示词库上线（2026-12-14 11:15 UTC）之前的旧词表老图不再发
        and (${relaxed} or ${factory} <> 'latent-v1' or a.created_at > '2026-12-14T11:15:00Z')
        -- 老词表的作品（含它的后代）不再发（只有实在没图可发、退而求其次时才放行）；
        -- 测试机器人（robot-）留下的作品不当池子
        and (${relaxed} or ${factory} <> 'latent-v1' or a.genome::text not like '%Vertical 9:16 composition%')
        -- 我（Claude）自己测试用的身份（claude-）造的也不发给别人
        and (a.owner = ${visitor} or ((a.maker is null or a.maker not like 'robot%') and a.owner not like 'claude-%' and coalesce(a.maker, '') not like 'claude-%'))
        -- 新鲜：没人留下过的库存只拿最近 3 天的；被人留下过（有 maker）的老字号一直可用。
        and (${relaxed} or a.owner = ${visitor} or a.maker is not null or i.created_at > now() - interval '3 days')
        and not exists (
          select 1 from stream.judgment j where j.visitor = ${visitor} and j.artifact_id = a.id)
        and not exists (
          select 1 from stream.served s
          where s.visitor = ${visitor} and s.artifact_id = a.id
            and s.created_at > now() - interval '20 minutes' and not ${relaxed})
      -- 新画的优先进候选（几小时内的），再随机；旧图只在新的不够时补位。
      order by (a.created_at > ${SOURCE_SINCE}::timestamptz) desc, (a.created_at > now() - interval '6 hours') desc, random()
      limit ${limit}`;
    return rows.map((r) => ({
      artifactId: r.id,
      genome: r.genome,
      // 自己的沿用造它时的身份；别人的：有人留下过的算池子，没有的只是现成的随机图。
      arm: (r.own
        ? r.arm
        : r.maker && r.maker !== visitor
          ? "pool"
          : "control") as Arm,
      maker: r.maker,
      own: r.own,
      oldSource: r.old_source,
    }));
  } finally {
    await sql.end();
  }
}

/**
 * 重看：他以前看过、没有秒划掉（停留 1.2 秒以上，或赞过、收藏、截图）、两小时内没再发给他的图。
 * 新图不够时用来补，不让信息流断。测试身份造的、老词表的不算。
 */
export async function replayFor<G>(
  visitor: string,
  factory: string,
  limit: number
): Promise<{ artifactId: string; genome: G }[]> {
  if (limit <= 0) {
    return [];
  }
  const sql = db();
  try {
    const rows = await sql<{ id: string; genome: G }[]>`
      select a.id, a.genome
      from stream.artifact a join stream.image i on i.artifact_id = a.id
      where a.factory = ${factory}
        and a.genome::text not like '%Vertical 9:16 composition%'
        and (a.owner = ${visitor} or ((a.maker is null or a.maker not like 'robot%') and a.owner not like 'claude-%' and coalesce(a.maker, '') not like 'claude-%'))
        and exists (
          select 1 from stream.judgment j where j.visitor = ${visitor} and j.artifact_id = a.id
            and (j.dwell_ms >= 1200 or j.liked or j.saved or j.captured))
        and not exists (
          select 1 from stream.served s where s.visitor = ${visitor} and s.artifact_id = a.id
            and s.created_at > now() - interval '2 hours')
      order by random()
      limit ${limit}`;
    return rows.map((r) => ({ artifactId: r.id, genome: r.genome }));
  } finally {
    await sql.end();
  }
}

/**
 * 打开页面的头几张：服务器渲染页面时就从公共池里拿已经画好的图，跟着 HTML 一起发，
 * 浏览器不用等任何接口就能看到第一张（不再有“正在画”的黑屏）。不知道是谁（访客编号在浏览器里），
 * 所以拿的是全站的：有人留下过的优先，再是最近画的。测试身份造的、老词表的不拿。
 */
export async function openingCards<G>(
  factory: string,
  limit: number
): Promise<{ artifactId: string; genome: G }[]> {
  const sql = db();
  try {
    const rows = await sql<{ id: string; genome: G }[]>`
      select a.id, a.genome
      from stream.artifact a join stream.image i on i.artifact_id = a.id
      where a.factory = ${factory}
        and a.created_at > '2026-12-14T11:15:00Z'
        and a.genome::text not like '%Vertical 9:16 composition%'
        -- 早先两张图合成的、几句话混成的不再发
        and jsonb_array_length(a.genome->'text') = 1
        and coalesce(jsonb_array_length(a.genome->'refs'), 0) < 2
        and a.owner not like 'robot%' and a.owner not like 'claude-%'
        and coalesce(a.maker, '') not like 'robot%' and coalesce(a.maker, '') not like 'claude-%'
      order by (a.created_at > ${SOURCE_SINCE}::timestamptz) desc, (a.maker is not null) desc, i.created_at desc
      limit 200`;
    // 头部的 200 张里随机挑，每次打开不一样。
    for (let k = rows.length - 1; k > 0; k--) {
      const j = Math.floor(Math.random() * (k + 1));
      [rows[k], rows[j]] = [rows[j], rows[k]];
    }
    return rows
      .slice(0, limit)
      .map((r) => ({ artifactId: r.id, genome: r.genome }));
  } finally {
    await sql.end();
  }
}

/** 记下这些作品已经发给他了。 */
export async function markServed(
  visitor: string,
  rows: { artifactId: string; arm: Arm }[]
) {
  if (rows.length === 0) {
    return;
  }
  const sql = db();
  try {
    const served = rows.map((r) => ({ artifact_id: r.artifactId, arm: r.arm }));
    await sql`
      insert into stream.served (visitor, artifact_id, arm)
      select ${visitor}, x.artifact_id, x.arm
      from jsonb_to_recordset(${sql.json(served as unknown as postgres.JSONValue)})
        as x(artifact_id uuid, arm text)
      on conflict (visitor, artifact_id) do update set created_at = now(), arm = excluded.arm`;
  } finally {
    await sql.end();
  }
}

/** 过期：超过 3 天、没人留下过（没赞没收藏没存没分享）、也不在公共池里的图，删掉图片本体省空间。作品记录和判断都保留。 */
export async function expireStale(): Promise<number> {
  const sql = db();
  try {
    const rows = await sql`
      delete from stream.image i
      using stream.artifact a
      where a.id = i.artifact_id
        and i.created_at < now() - interval '3 days'
        and a.maker is null
        and not exists (
          select 1 from stream.judgment j
          where j.artifact_id = a.id and (j.liked or j.saved or j.shared or j.captured))
      returning 1`;
    return rows.length;
  } finally {
    await sql.end();
  }
}

// ---------- 图像特征（每张画好的图一串数字，学口味用；表见 lib/db/migrations/manual/stream-embedding.sql） ----------

export async function saveEmbedding(artifactId: string, vec: number[]) {
  const sql = db();
  try {
    await sql`
      insert into stream.embedding (artifact_id, vec)
      values (${artifactId}, ${vec})
      on conflict (artifact_id) do nothing`;
  } finally {
    await sql.end();
  }
}

/** 已出好图但还没有特征的作品（旧图补算用，最近的在前）。 */
export async function unembedded(limit: number): Promise<string[]> {
  const sql = db();
  try {
    const rows = await sql<{ artifact_id: string }[]>`
      select i.artifact_id from stream.image i
      where not exists (select 1 from stream.embedding e where e.artifact_id = i.artifact_id)
      order by i.created_at desc limit ${limit}`;
    return rows.map((r) => r.artifact_id);
  } finally {
    await sql.end();
  }
}

/** 口味模型用：他按时间顺序的判断，连同每张图的特征向量（还没有特征的图不在里面）。 */
export async function tasteRows(
  visitor: string
): Promise<{ judgment: Judgment; vec: number[] }[]> {
  const sql = db();
  try {
    const rows = await sql<
      {
        artifact_id: string;
        dwell_ms: number;
        velocity: number;
        liked: boolean;
        saved: boolean;
        shared: boolean;
        revisited: boolean;
        captured: boolean;
        vec: number[];
      }[]
    >`
      select j.artifact_id, j.dwell_ms, j.velocity, j.liked, j.saved, j.shared, j.revisited,
             j.captured, e.vec
      from stream.judgment j join stream.embedding e on e.artifact_id = j.artifact_id
      where j.visitor = ${visitor}
      order by j.created_at`;
    return rows.map((r) => ({
      judgment: {
        artifactId: r.artifact_id,
        dwellMs: r.dwell_ms,
        velocity: r.velocity,
        liked: r.liked,
        saved: r.saved,
        shared: r.shared,
        revisited: r.revisited,
        captured: r.captured,
      },
      vec: r.vec,
    }));
  } finally {
    await sql.end();
  }
}

/**
 * 全站真人对这些作品的判断：多少人看过、多少人留下（点赞 / 收藏 / 截图 / 分享 / 回看，
 * 或停留到他自己平常的两倍以上）。不算测试身份（robot-），不算他自己。
 * 用来给刚来的人先看大家留下得多的作品，像新用户先看热门。
 */
/** 一张作品被真人刷过时的行为统计（不算他自己、测试身份）。重推荐的多目标信号。 */
export type ArtifactStats = {
  imp: number;
  likes: number;
  keeps: number;
  skips: number;
  ageHours: number;
};

export async function artifactStats(
  visitor: string,
  ids: string[]
): Promise<Map<string, ArtifactStats>> {
  const out = new Map<string, ArtifactStats>();
  if (ids.length === 0) {
    return out;
  }
  const sql = db();
  try {
    const rows = await sql<
      {
        id: string;
        imp: number;
        likes: number;
        keeps: number;
        skips: number;
        age: number;
      }[]
    >`
      with others as (
        select j.* from stream.judgment j
        where j.artifact_id = any(${ids}::uuid[])
          and j.visitor <> ${visitor} and j.visitor not like 'robot%' and j.visitor not like 'claude-%'),
      typical as (
        select visitor, percentile_cont(0.5) within group (order by dwell_ms) med
        from stream.judgment where visitor in (select distinct visitor from others) group by visitor),
      per as (
        select o.artifact_id, o.visitor,
          bool_or(o.liked) liked,
          bool_or(o.saved or o.captured or o.shared or o.revisited or o.dwell_ms >= 2 * greatest(t.med, 300)) kept,
          bool_and(o.dwell_ms < 450) skipped
        from others o join typical t using (visitor) group by 1, 2)
      select a.id::text id,
        count(p.visitor)::int imp,
        count(*) filter (where p.liked)::int likes,
        count(*) filter (where p.kept)::int keeps,
        count(*) filter (where p.skipped)::int skips,
        extract(epoch from now() - a.created_at)::float / 3600 age
      from stream.artifact a left join per p on p.artifact_id = a.id
      where a.id = any(${ids}::uuid[])
      group by a.id, a.created_at`;
    for (const r of rows) {
      out.set(r.id, {
        imp: r.imp,
        likes: r.likes,
        keeps: r.keeps,
        skips: r.skips,
        ageHours: r.age,
      });
    }
    return out;
  } finally {
    await sql.end();
  }
}

export async function keptByOthers(
  visitor: string,
  ids: string[]
): Promise<Map<string, { seen: number; kept: number }>> {
  const out = new Map<string, { seen: number; kept: number }>();
  if (ids.length === 0) {
    return out;
  }
  const sql = db();
  try {
    const rows = await sql<{ id: string; seen: number; kept: number }[]>`
      with others as (
        select j.* from stream.judgment j
        where j.artifact_id = any(${ids}::uuid[])
          and j.visitor <> ${visitor} and j.visitor not like 'robot%'),
      typical as (
        select visitor, percentile_cont(0.5) within group (order by dwell_ms) med
        from stream.judgment
        where visitor in (select distinct visitor from others)
        group by visitor),
      per as (
        select o.artifact_id, o.visitor,
          bool_or(o.liked or o.saved or o.captured or o.shared or o.revisited
            or o.dwell_ms >= 2 * greatest(t.med, 300)) kept
        from others o join typical t using (visitor)
        group by 1, 2)
      select artifact_id::text id, count(*)::int seen, count(*) filter (where kept)::int kept
      from per group by 1`;
    for (const r of rows) {
      out.set(r.id, { seen: r.seen, kept: r.kept });
    }
  } finally {
    await sql.end();
  }
  return out;
}

/** 他那条线的线头已经画好、还没发给他的下一代（最新的在前）。 */
export async function readyChildrenOf<G>(
  visitor: string,
  head: string,
  limit = 10
): Promise<{ artifactId: string; genome: G }[]> {
  const sql = db();
  try {
    const rows = await sql<{ id: string; genome: G }[]>`
      select a.id, a.genome from stream.artifact a
      where a.owner = ${visitor} and ${head}::uuid = any(a.parents)
        and exists (select 1 from stream.image i where i.artifact_id = a.id)
        and not exists (
          select 1 from stream.served s where s.visitor = ${visitor} and s.artifact_id = a.id)
      order by a.created_at desc limit ${limit}`;
    return rows.map((r) => ({ artifactId: r.id, genome: r.genome }));
  } finally {
    await sql.end();
  }
}

/** 最近发给他的作品的过程（新的在前）。 */
export async function recentServedGenomes<G>(
  visitor: string,
  limit = 30
): Promise<G[]> {
  const sql = db();
  try {
    const rows = await sql<{ genome: G }[]>`
      select a.genome from stream.served s join stream.artifact a on a.id = s.artifact_id
      where s.visitor = ${visitor}
      order by s.created_at desc limit ${limit}`;
    return rows.map((r) => r.genome);
  } finally {
    await sql.end();
  }
}
