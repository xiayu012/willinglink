import { markImage } from "../mark";
import { fetchHosted, hostImage, unhost } from "./image-host";
import "server-only";

// 存储：作品（配方原样存）、给谁看过（served）、判断。表见
// lib/db/migrations/manual/stream-evolve.sql 和 stream-recipe.sql。

import postgres from "postgres";
import type { Arm, Judgment } from "./value";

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
    // 给他看过的，或谁都能看的才算；没发布的、撤下来的不算。
    // 打开网站时最先摆出来的几张不经过推荐，没记“给他看过”，以前点的赞就丢了：在这里补记。
    const ids = [...new Set(rows.map((r) => r.artifact_id))];
    await sql`
      insert into stream.served (visitor, artifact_id, arm)
      select ${visitor}, a.id, 'pool' from stream.artifact a
      join stream.image i on i.artifact_id = a.id
      where a.id = any(${ids}::uuid[])
        and not exists (select 1 from stream.scene s where s.id = a.id and s.published_at is null)
        and not exists (select 1 from stream.moderation m where m.artifact_id = a.id and m.hidden_at is not null)
      on conflict do nothing`;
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

// ---------- 真图（提示词工厂出的图，存库，按作品编号取） ----------

export async function loadImage(
  artifactId: string
): Promise<{ bytes: Uint8Array; mime: string } | null> {
  const hosted = await fetchHosted(artifactId).catch(() => null);
  if (hosted) {
    return hosted;
  }
  // 搬家前的旧图还在数据库里；空的表示图在文件托管那边。
  const sql = db();
  try {
    const [row] = await sql<{ bytes: Uint8Array; mime: string }[]>`
      select bytes, mime from stream.image
      where artifact_id = ${artifactId} and octet_length(bytes) > 0`;
    return row ?? null;
  } finally {
    await sql.end();
  }
}

/** 这几张里，用现在这批提示词画的（旧来源的图不再往下造）。 */
export async function newSourceArtifacts(
  ids: string[]
): Promise<{ id: string; factory: string; genome: unknown }[]> {
  const sql = db();
  try {
    return await sql<{ id: string; factory: string; genome: unknown }[]>`
      select a.id::text, a.factory, a.genome from stream.artifact a
      where a.id = any(${ids}::uuid[]) and a.created_at > ${SOURCE_SINCE}::timestamptz
        -- 被举报撤下来的（../moderate）
        and not exists (select 1 from stream.moderation m where m.artifact_id = a.id and m.hidden_at is not null)
        -- 场记板做的，没发布就不往公共池里繁殖
        and not exists (select 1 from stream.scene sc where sc.id = a.id and sc.published_at is null)`;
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

/** 搬家用：还存在数据库里的图（编号和大小），按编号一批批往后拿。 */
export async function storedImages(after: string, limit: number) {
  const sql = db();
  try {
    return await sql<{ id: string; size: number }[]>`
      select artifact_id::text as id, octet_length(bytes)::int as size from stream.image
      where artifact_id > ${after}::uuid and octet_length(bytes) > 0
      order by artifact_id limit ${limit}`;
  } finally {
    await sql.end();
  }
}

export async function storedBytes(id: string) {
  const sql = db();
  try {
    const [row] = await sql<{ bytes: Uint8Array; mime: string }[]>`
      select bytes, mime from stream.image where artifact_id = ${id}`;
    return row ?? null;
  } finally {
    await sql.end();
  }
}

export async function saveImage(
  artifactId: string,
  original: Uint8Array,
  originalMime: string
) {
  // 每张图都带上 AI 标记再存。万一加不上，图照样给他，日志里留着。
  const { bytes, mime } = await markImage(artifactId, original).catch(
    (error) => {
      console.error("[stream/mark]", artifactId, error);
      return { bytes: original, mime: originalMime };
    }
  );
  // 图放文件托管，库里只记“这张画好了”（bytes 留空）。先放好图再记，不会出现记了却没图。
  await hostImage(artifactId, bytes, mime);
  const sql = db();
  try {
    await sql`
      insert into stream.image (artifact_id, bytes, mime)
      values (${artifactId}, ''::bytea, ${mime})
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
           where a.factory = ${factory} and j.status in ('queued', 'running')
             -- 批量导入排着的不占用户的名额：它们只用当天剩下的额度慢慢画
             and not (j.visitor = '__import' and j.status = 'queued'))) as planned`;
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
        arm: string;
        maker: string | null;
        own: boolean;
        old_source: boolean;
      }[]
    >`
      select a.id, a.arm, a.maker, (a.owner = ${visitor}) as own,
        (a.created_at <= ${SOURCE_SINCE}::timestamptz) as old_source
      from stream.artifact a join stream.image i on i.artifact_id = a.id
      where a.factory = ${factory}
        -- 被举报撤下来的，和他自己举报过的（../moderate）
        and not exists (select 1 from stream.moderation m where m.artifact_id = a.id and m.hidden_at is not null)
        and not exists (select 1 from stream.report r where r.artifact_id = a.id and r.visitor = ${visitor})
        -- 场记板做的，本人点了发布才给别人刷；本人在右上角看，不再发给他（老板 2026-12-17）
        and not exists (select 1 from stream.scene sc where sc.id = a.id
          and (sc.published_at is null or sc.visitor = ${visitor}))
        -- 真实提示词库上线（2026-12-14 11:15 UTC）之前的旧词表老图不再发
        and (${relaxed} or ${factory} <> 'latent-v1' or a.created_at > '2026-12-14T11:15:00Z')
        -- 老词表的作品（含它的后代）不再发（只有实在没图可发、退而求其次时才放行）；
        -- 测试机器人（robot-）留下的作品不当池子
        and (${relaxed} or ${factory} <> 'latent-v1' or a.genome::text not like '%Vertical 9:16 composition%')
        -- 我（Claude）自己测试用的身份（claude-）造的也不发给别人
        and (a.owner = ${visitor} or ((a.maker is null or a.maker not like 'robot%') and a.owner not like 'claude-%' and coalesce(a.maker, '') not like 'claude-%'))
        -- 新鲜：没人留下过的库存只拿最近 3 天的；被人留下过（有 maker）的老字号一直可用。
        -- 老板批量导入的（__import）一直可用，不算过期库存
        and (${relaxed} or a.owner = ${visitor} or a.maker is not null or a.owner = '__import' or i.created_at > now() - interval '3 days')
        and not exists (
          select 1 from stream.judgment j where j.visitor = ${visitor} and j.artifact_id = a.id)
        and not exists (
          select 1 from stream.served s
          where s.visitor = ${visitor} and s.artifact_id = a.id
            and s.created_at > now() - interval '20 minutes' and not ${relaxed})
      -- 新画的优先进候选（刚从被留下的那张造出来的、刚补的库存都在里面），旧图只在新的不够时补位。
      order by a.created_at desc
      limit ${limit}`;
    return (await withGenomes<G, (typeof rows)[number]>(rows)).map((r) => ({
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
        -- 被举报撤下来的，和他自己举报过的（../moderate）
        and not exists (select 1 from stream.moderation m where m.artifact_id = a.id and m.hidden_at is not null)
        and not exists (select 1 from stream.report r where r.artifact_id = a.id and r.visitor = ${visitor})
        -- 场记板做的，本人点了发布才给别人刷；本人在右上角看，不再发给他（老板 2026-12-17）
        and not exists (select 1 from stream.scene sc where sc.id = a.id
          and (sc.published_at is null or sc.visitor = ${visitor}))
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
        -- 被举报撤下来的（../moderate）
        and not exists (select 1 from stream.moderation m where m.artifact_id = a.id and m.hidden_at is not null)
        -- 场记板做的，本人点了发布才进信息流（老板 2026-12-17）
        and not exists (select 1 from stream.scene sc where sc.id = a.id and sc.published_at is null)
        and a.created_at > '2026-12-14T11:15:00Z'
        and a.genome::text not like '%Vertical 9:16 composition%'
        -- 早先两张图合成的、几句话混成的不再发（只有小模型的作品有这两样；工作流画的没有）
        and (${factory} <> 'latent-v1' or (jsonb_array_length(a.genome->'text') = 1
          and coalesce(jsonb_array_length(a.genome->'refs'), 0) < 2))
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

/** 这些作品存着的通用生产记录（../record），没存的不在结果里。 */
export async function storedRecords(
  ids: string[]
): Promise<Map<string, unknown>> {
  if (ids.length === 0) {
    return new Map();
  }
  const sql = db();
  try {
    const rows = await sql<{ id: string; record: unknown }[]>`
      select id::text, record from stream.artifact
      where id = any(${ids}::uuid[]) and record is not null`;
    return new Map(rows.map((r) => [r.id, r.record]));
  } finally {
    await sql.end();
  }
}

/** 记下这些作品已经发给他了。ranker：并排试的时候，这一批是哪种挑法挑的。 */
export async function markServed(
  visitor: string,
  rows: { artifactId: string; arm: Arm }[],
  ranker: string | null = null
) {
  if (rows.length === 0) {
    return;
  }
  const sql = db();
  try {
    const served = rows.map((r) => ({ artifact_id: r.artifactId, arm: r.arm }));
    await sql`
      insert into stream.served (visitor, artifact_id, arm, ranker, fed)
      select ${visitor}, x.artifact_id, x.arm, ${ranker}, true
      from jsonb_to_recordset(${sql.json(served as unknown as postgres.JSONValue)})
        as x(artifact_id uuid, arm text)
      on conflict (visitor, artifact_id) do update set created_at = now(), arm = excluded.arm,
        ranker = excluded.ranker, fed = true`;
  } finally {
    await sql.end();
  }
}

/** 过期：超过 3 天、没人留下过（没赞没收藏没存没分享）、也不在公共池里的图，删掉图片本体省空间。作品记录和判断都保留。 */
export async function expireStale(): Promise<number> {
  const sql = db();
  try {
    const rows = await sql<{ id: string }[]>`
      delete from stream.image i
      using stream.artifact a
      where a.id = i.artifact_id
        and i.created_at < now() - interval '3 days'
        and a.maker is null
        and not exists (
          select 1 from stream.judgment j
          where j.artifact_id = a.id and (j.liked or j.saved or j.shared or j.captured))
      returning i.artifact_id::text as id`;
    await unhost(rows.map((r) => r.id));
    return rows.length;
  } finally {
    await sql.end();
  }
}

/**
 * 全站真人对这些作品的判断：多少人看过、多少人留下（点赞 / 收藏 / 截图 / 分享 / 回看，
 * 或停留到他自己平常的两倍以上）。不算测试身份（robot-），不算他自己。
 * 用来给刚来的人先看大家留下得多的作品，像新用户先看热门。
 */
// 作品的描述和源头画好就不再变，服务器记在内存里，不用每刷一下就从数据库重取几百份
// （2026-12-15：数据库一个月的流量用完，这也是原因之一）。重启会忘，忘了再取就是。
const REMEMBER = 20_000;
const GENOMES = new Map<string, unknown>();
const ROOTS = new Map<string, string>();

function remember<V>(map: Map<string, V>, rows: [string, V][]) {
  if (map.size + rows.length > REMEMBER) {
    map.clear();
  }
  for (const [id, value] of rows) {
    map.set(id, value);
  }
}

/** 给每一行配上作品的描述，只向数据库要没见过的。 */
async function withGenomes<G, R extends { id: string }>(
  rows: readonly R[]
): Promise<(R & { genome: G })[]> {
  const have = new Map(rows.map((r) => [r.id, GENOMES.get(r.id)]));
  const missing = [...have]
    .filter(([, g]) => g === undefined)
    .map(([id]) => id);
  if (missing.length > 0) {
    const sql = db();
    try {
      const found = await sql<{ id: string; genome: unknown }[]>`
        select id::text, genome from stream.artifact where id = any(${missing}::uuid[])`;
      remember(
        GENOMES,
        found.map((r) => [r.id, r.genome])
      );
      for (const r of found) {
        have.set(r.id, r.genome);
      }
    } finally {
      await sql.end();
    }
  }
  return rows.map((r) => ({ ...r, genome: have.get(r.id) as G }));
}

/** 他最近刷过的每一张，从新到旧：看了多久、有没有留下。推荐实时反馈用，现取现算，不存成档案。 */
export async function recentReactions<G>(
  visitor: string,
  limit = 400
): Promise<
  { id: string; genome: G; dwellMs: number; liked: boolean; kept: boolean }[]
> {
  const sql = db();
  try {
    const rows = await sql<
      { id: string; dwellMs: number; liked: boolean; kept: boolean }[]
    >`
      select j.artifact_id::text as id, j.dwell_ms as "dwellMs", j.liked,
        (j.liked or j.saved or j.captured or j.shared) as kept
      from stream.judgment j
      where j.visitor = ${visitor}
      order by j.created_at desc limit ${limit}`;
    return await withGenomes<G, (typeof rows)[number]>(rows);
  } finally {
    await sql.end();
  }
}

/** 每张作品最早是从哪一张往下造出来的（顺着来源一路往上找）。同一个源头的就是同一类。 */
export async function rootsOf(ids: string[]): Promise<Map<string, string>> {
  const missing = ids.filter((id) => !ROOTS.has(id));
  const answer = () => new Map(ids.map((id) => [id, ROOTS.get(id) ?? id]));
  if (missing.length === 0) {
    return answer();
  }
  const sql = db();
  try {
    const rows = await sql<{ id: string; root: string }[]>`
      with recursive up as (
        select id, id as root, parents, 0 as d from stream.artifact where id = any(${missing}::uuid[])
        union all
        select up.id, p.id, p.parents, up.d + 1
        from up join stream.artifact p on p.id = up.parents[1] where up.d < 40)
      select distinct on (id) id::text, root::text from up order by id, d desc`;
    remember(
      ROOTS,
      rows.map((r) => [r.id, r.root])
    );
    return answer();
  } finally {
    await sql.end();
  }
}

/** 一张作品被真人刷过时的行为统计（不算他自己、测试身份）。重推荐的多目标信号。 */
export type ArtifactStats = {
  imp: number;
  likes: number;
  keeps: number;
  skips: number;
  ageHours: number;
};

export async function artifactStats(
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
          and j.visitor not like 'robot%' and j.visitor not like 'claude-%'),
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

/** 最近发给他的作品的过程（新的在前）。 */
export async function recentServed<G>(
  visitor: string,
  limit = 30
): Promise<{ id: string; genome: G }[]> {
  const sql = db();
  try {
    const rows = await sql<{ id: string }[]>`
      select a.id::text from stream.served s join stream.artifact a on a.id = s.artifact_id
      where s.visitor = ${visitor}
      order by s.created_at desc limit ${limit}`;
    return await withGenomes<G, { id: string }>(rows);
  } finally {
    await sql.end();
  }
}

/** 场记板：他的原话和它说的是哪张图。被婉拒的只记次数，不留原话。 */
export async function recordScene(scene: {
  id: string;
  visitor: string;
  source: string | null;
  words: string | null;
  about: "this" | "new" | "declined";
}) {
  const sql = db();
  try {
    await sql`insert into stream.scene ${sql(scene, "id", "visitor", "source", "words", "about")}
      on conflict (id) do nothing`;
  } finally {
    await sql.end();
  }
}

export type Version = {
  id: string;
  /** 他说了什么才有这一版。别人的图、一开始就在的图是 null */
  words: string | null;
  factory: string;
  genome: unknown;
};

/**
 * 眼前这张，和它是从哪几版一路改过来的（从新到旧，眼前这张排第一）。
 * 只带他自己说过的话：图可能是别人发布的，别人的原话不能给出来。
 */
export async function sceneThread(
  visitor: string,
  id: string
): Promise<Version[]> {
  const sql = db();
  try {
    return await sql<Version[]>`
      with recursive line as (
        select ${id}::uuid as id, 0 as depth
        union all
        select s.source, line.depth + 1
        from line join stream.scene s on s.id = line.id
        where s.visitor = ${visitor} and s.about = 'this'
          and s.source is not null and line.depth < 6
      )
      select a.id::text, s.words, a.factory, a.genome
      from line
      join stream.artifact a on a.id = line.id
      left join stream.scene s on s.id = line.id and s.visitor = ${visitor}
      order by line.depth`;
  } finally {
    await sql.end();
  }
}

export async function scenesToday(visitor: string): Promise<number> {
  const sql = db();
  try {
    const [row] = await sql<{ n: number }[]>`
      select count(*)::int n from stream.scene
      where visitor = ${visitor} and created_at > now() - interval '1 day'`;
    return row?.n ?? 0;
  } finally {
    await sql.end();
  }
}

/** 右上角那几个小圆圈各画到哪了。只答本人说的。 */
export async function sceneStates(visitor: string, ids: string[]) {
  const sql = db();
  try {
    return await sql<{ id: string; state: "drawing" | "ready" | "failed" }[]>`
      select s.id::text, case
        when exists (select 1 from stream.image i where i.artifact_id = s.id) then 'ready'
        when s.about <> 'declined' and s.created_at > now() - interval '30 seconds' then 'drawing'
        when s.about = 'declined' or not exists (
          select 1 from stream.job j where j.artifact_id = s.id and j.status in ('queued', 'running')) then 'failed'
        else 'drawing' end as state
      from stream.scene s where s.visitor = ${visitor} and s.id = any(${ids}::uuid[])`;
  } finally {
    await sql.end();
  }
}

/**
 * 发布前要再听一遍的话：这张的描述和改法，连同它是照着哪几张自己做的改出来的。
 * 不是他的、或还没画好，就返回 null。
 */
export async function sceneStory(
  visitor: string,
  id: string
): Promise<{ factory: string; genome: unknown }[] | null> {
  const sql = db();
  try {
    const rows = await sql<{ factory: string; genome: unknown }[]>`
      with recursive line as (
        select a.id, a.factory, a.genome, a.parents, 0 as depth
        from stream.artifact a
        join stream.scene s on s.id = a.id and s.visitor = ${visitor}
        join stream.image i on i.artifact_id = a.id
        where a.id = ${id}
        union all
        select a.id, a.factory, a.genome, a.parents, line.depth + 1
        from line
        join stream.artifact a on a.id = any(line.parents)
        join stream.scene s on s.id = a.id
        where line.depth < 8
      )
      select factory, genome from line order by depth`;
    return rows.length > 0 ? rows : null;
  } finally {
    await sql.end();
  }
}

/** 发布 / 收回。只认本人。 */
export async function setPublished(visitor: string, id: string, on: boolean) {
  const sql = db();
  try {
    const rows = await sql`
      update stream.scene set published_at = ${on ? sql`now()` : null}
      where id = ${id} and visitor = ${visitor} returning id`;
    return rows.length > 0;
  } finally {
    await sql.end();
  }
}
