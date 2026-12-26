// 举报和下架（老板 2026-12-17：模仿大平台，事前拦一道，漏网的靠举报）。见 README.md。
import "server-only";
import { timingSafeEqual } from "node:crypto";
import postgres from "postgres";
import { hostImage, unhost } from "../recipe/image-host";
import { loadImage } from "../recipe/store";
import type { Reason } from "./reasons";

/** 一个人一天最多能让几张图当场下架。超过的照样记下来等人看，只是不先撤。涉及未成年人的不算在内。 */
const HIDES_PER_DAY = 10;
/** 发布的图有这么多张被判删除，就不能再发布。涉及未成年人的一张就够。 */
const STRIKES = 3;
/** 涉及未成年人时，照着它往下造的也一起撤，最多这么多张 */
const FAMILY = 500;

function db() {
  const url = process.env.POSTGRES_URL?.trim();
  if (!url) {
    throw new Error("Stream storage is unavailable");
  }
  return postgres(url, { max: 1, idle_timeout: 5 });
}
type Sql = ReturnType<typeof db>;

/** 把图从公开的地方挪到锁着的地方。先存好再撤，中途出错也不会丢；没挪成的下次再挪。 */
async function seal(sql: Sql, ids: string[]) {
  for (const id of ids) {
    try {
      const image = await loadImage(id);
      if (!image) {
        continue;
      }
      await sql`update stream.moderation set bytes = ${Buffer.from(image.bytes)}, mime = ${image.mime}
        where artifact_id = ${id}`;
      await sql`update stream.image set bytes = ''::bytea where artifact_id = ${id}`;
      await unhost([id]);
    } catch (error) {
      console.error("[stream/moderate] seal", id, error);
    }
  }
}

/** 照着这张往下造的所有后代。 */
async function family(sql: Sql, id: string): Promise<string[]> {
  const rows = await sql<{ id: string }[]>`
    with recursive kids as (
      select id from stream.artifact where ${id}::uuid = any(parents)
      union
      select a.id from stream.artifact a join kids on kids.id = any(a.parents)
    )
    select id::text from kids limit ${FAMILY}`;
  return rows.map((r) => r.id);
}

export type ReportReply = "hidden" | "noted" | "unknown";

/** hidden：已经先撤下来了；noted：记下了，等人看；unknown：没有这张，或它本来就不公开。 */
export async function reportWork(
  visitor: string,
  id: string,
  reason: Reason
): Promise<ReportReply> {
  const sql = db();
  try {
    const [work] = await sql<
      { hidden: boolean; restored: boolean; used: number }[]
    >`
      select m.hidden_at is not null as hidden,
        coalesce(m.decision = 'restored', false) as restored,
        (select count(*)::int from stream.report r where r.visitor = ${visitor}
          and r.hid and r.reason <> 'minor' and r.created_at > now() - interval '1 day') as used
      from stream.artifact a
      join stream.image i on i.artifact_id = a.id
      left join stream.moderation m on m.artifact_id = a.id
      where a.id = ${id} and not exists (
        select 1 from stream.scene s where s.id = a.id and s.published_at is null)`;
    if (!work) {
      return "unknown";
    }
    // 人已经看过、放回来的，再有人举报只记下来，不反复撤。
    const hide =
      !work.hidden &&
      !work.restored &&
      (reason === "minor" || work.used < HIDES_PER_DAY);
    const fresh = await sql`
      insert into stream.report (artifact_id, visitor, reason, hid)
      values (${id}, ${visitor}, ${reason}, ${hide})
      on conflict (artifact_id, visitor) do nothing returning id`;
    if (fresh.length === 0) {
      return work.hidden ? "hidden" : "noted";
    }
    await sql`
      insert into stream.moderation (artifact_id, reason, hidden_at)
      values (${id}, ${reason}, ${hide ? sql`now()` : null})
      on conflict (artifact_id) do update set
        reason = case when excluded.reason = 'minor' then 'minor' else stream.moderation.reason end,
        hidden_at = coalesce(stream.moderation.hidden_at, excluded.hidden_at)`;
    const down = hide ? [id] : [];
    // 后来的人才说涉及未成年人：图可能早就撤了，后代这时候也要撤。
    if (reason === "minor" && !work.restored) {
      const kids = await family(sql, id);
      if (kids.length > 0) {
        await sql`
          insert into stream.moderation (artifact_id, reason, because, hidden_at)
          select k, 'minor', ${id}, now() from unnest(${kids}::uuid[]) k
          on conflict (artifact_id) do update set
            hidden_at = coalesce(stream.moderation.hidden_at, now())
          where stream.moderation.decision is distinct from 'restored'`;
        down.push(...kids);
      }
    }
    await seal(sql, down);
    return hide || work.hidden ? "hidden" : "noted";
  } finally {
    await sql.end();
  }
}

/** 机器看图发现的（look.ts）在举报表里的署名 */
const MACHINE = "check";

/** 机器看出涉及未成年人的，或画了版权角色的：没发布的也撤，图锁起来留着。人看过放回来的不再撤。 */
export async function lockFound(id: string, reason: "minor" | "copyright") {
  const sql = db();
  try {
    await sql`
      insert into stream.report (artifact_id, visitor, reason, hid)
      values (${id}, ${MACHINE}, ${reason}, true)
      on conflict (artifact_id, visitor) do nothing`;
    const locked = await sql`
      insert into stream.moderation (artifact_id, reason, hidden_at)
      values (${id}, ${reason}, now())
      on conflict (artifact_id) do update set
        reason = case when stream.moderation.reason = 'minor' then 'minor' else excluded.reason end,
        hidden_at = coalesce(stream.moderation.hidden_at, now())
      where stream.moderation.decision is distinct from 'restored'
      returning artifact_id`;
    if (locked.length > 0) {
      await seal(sql, [id]);
    }
  } finally {
    await sql.end();
  }
}

/** 这张现在撤下来了吗。 */
export async function isHidden(id: string): Promise<boolean> {
  const sql = db();
  try {
    const rows = await sql`select 1 from stream.moderation
      where artifact_id = ${id} and hidden_at is not null`;
    return rows.length > 0;
  } finally {
    await sql.end();
  }
}

/** 这个人还能不能发布。 */
export async function mayPublish(visitor: string): Promise<boolean> {
  const sql = db();
  try {
    const [row] = await sql<{ n: number; minor: boolean }[]>`
      select count(*)::int as n, coalesce(bool_or(m.reason = 'minor'), false) as minor
      from stream.moderation m join stream.scene s on s.id = m.artifact_id
      where s.visitor = ${visitor} and m.decision = 'removed'`;
    return !row?.minor && (row?.n ?? 0) < STRIKES;
  } finally {
    await sql.end();
  }
}

// ── 审核页 ──

export async function isReviewer(token: string): Promise<boolean> {
  const sql = db();
  try {
    const [row] = await sql<{ token: string }[]>`
      select token from stream.review_token where id = 1`;
    const a = Buffer.from(token);
    const b = Buffer.from(row?.token ?? "");
    return b.length > 0 && a.length === b.length && timingSafeEqual(a, b);
  } finally {
    await sql.end();
  }
}

export type Case = {
  id: string;
  hidden: boolean;
  decision: "restored" | "removed" | null;
  reasons: { reason: Reason; n: number }[];
  /** 一起撤下来的后代有几张 */
  kids: number;
  at: Date;
  /** 是看图的机器发现的 */
  machine: boolean;
  /** 涉及未成年人的，什么时候报告了 NCMEC */
  reported: Date | null;
};

/** 还没看的（或放回以后又有人举报的）排前面，最近决定过的在后面。 */
export async function loadCases(): Promise<{ open: Case[]; done: Case[] }> {
  const sql = db();
  try {
    const rows = await sql<(Case & { open: boolean })[]>`
      select m.artifact_id::text as id, m.hidden_at is not null as hidden, m.decision,
        (select coalesce(json_agg(json_build_object('reason', x.reason, 'n', x.n) order by x.n desc), '[]')
          from (select reason, count(*)::int n from stream.report r
            where r.artifact_id = m.artifact_id and r.visitor <> ${MACHINE}
            group by reason) x) as reasons,
        exists (select 1 from stream.report r
          where r.artifact_id = m.artifact_id and r.visitor = ${MACHINE}) as machine,
        m.ncmec_reported_at as reported,
        (select count(*)::int from stream.moderation k where k.because = m.artifact_id) as kids,
        r.last as at,
        (m.decision is null or (m.decision = 'restored' and r.last > m.decided_at)) as open
      from stream.moderation m
      join (select artifact_id, max(created_at) as last from stream.report group by 1) r
        on r.artifact_id = m.artifact_id
      order by (m.reason = 'minor') desc, r.last desc limit 300`;
    return {
      open: rows.filter((r) => r.open),
      done: rows.filter((r) => !r.open),
    };
  } finally {
    await sql.end();
  }
}

/** 审核页看的图：撤下来的在锁着的地方，没撤的还在原处。 */
export async function caseImage(id: string) {
  const sql = db();
  try {
    const [row] = await sql<
      { bytes: Uint8Array | null; mime: string | null }[]
    >`
      select bytes, mime from stream.moderation where artifact_id = ${id}`;
    if (!row) {
      return null;
    }
    return row.bytes && row.mime
      ? { bytes: row.bytes, mime: row.mime }
      : await loadImage(id);
  } finally {
    await sql.end();
  }
}

/** 放回：搬回公开的地方再露面。删除：再也不出现；锁着的那份留着当证据。跟着撤的后代一起处理。
 * 看图检查撤下的放不回来，谁都不行（老板 2026-12-26：Luna 是最低的底线）。
 */
export async function decide(id: string, decision: "restored" | "removed") {
  const sql = db();
  try {
    const found = await sql<
      {
        id: string;
        bytes: Uint8Array | null;
        mime: string | null;
        machine: boolean;
      }[]
    >`
      select artifact_id::text as id, bytes, mime,
        exists (select 1 from stream.report r
          where r.artifact_id = stream.moderation.artifact_id and r.visitor = ${MACHINE}) as machine
      from stream.moderation
      where artifact_id = ${id} or (because = ${id} and decision is not distinct from (
        select p.decision from stream.moderation p where p.artifact_id = ${id}))`;
    const rows =
      decision === "restored" ? found.filter((r) => !r.machine) : found;
    if (!rows.some((r) => r.id === id)) {
      return false;
    }
    const ids = rows.map((r) => r.id);
    if (decision === "restored") {
      for (const row of rows) {
        if (row.bytes && row.mime) {
          await hostImage(row.id, row.bytes, row.mime);
        }
      }
      await sql`update stream.moderation
        set decision = 'restored', decided_at = now(), hidden_at = null, bytes = null, mime = null
        where artifact_id = any(${ids}::uuid[])`;
      return true;
    }
    await sql`update stream.moderation
      set decision = 'removed', decided_at = now(), hidden_at = coalesce(hidden_at, now())
      where artifact_id = any(${ids}::uuid[])`;
    await seal(
      sql,
      rows.filter((r) => !r.bytes).map((r) => r.id)
    );
    return true;
  } finally {
    await sql.end();
  }
}
