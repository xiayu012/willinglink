// 举报和下架（老板 2026-12-17：模仿大平台，事前拦一道，漏网的靠举报）。见 README.md。
import "server-only";
import { randomBytes, timingSafeEqual } from "node:crypto";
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

// ── 私密图删除申请（TAKE IT DOWN Act：收到有效申请后 48 小时内删掉，一样的副本也删）──

/** 一天最多当场撤这么多，防有人拿它清空整个池子；超过的照样收下、计时，等人处理 */
const TAKEDOWNS_PER_DAY = { email: 10, everyone: 100 };

export type Takedown = {
  /** 认得出的作品编号 */
  id: string | null;
  details: string;
  name: string;
  email: string;
  relation: "me" | "agent";
};

/** 先撤再核实。返回编号，和图是不是已经撤下来了。 */
export async function requestTakedown(
  ask: Takedown
): Promise<{ code: string; hidden: boolean }> {
  const sql = db();
  try {
    const code = `T-${randomBytes(5).toString("hex").toUpperCase()}`;
    const [known] = ask.id
      ? await sql<{ id: string }[]>`
          select a.id::text from stream.artifact a
          join stream.image i on i.artifact_id = a.id where a.id = ${ask.id}`
      : [];
    const [used] = await sql<{ mine: number; all: number }[]>`
      select count(*) filter (where lower(email) = ${ask.email.toLowerCase()})::int as mine,
        count(*)::int as all
      from stream.takedown where hidden_at > now() - interval '1 day'`;
    // 先把申请记下来：后面哪一步出错，都还有人能看到、在计时。
    await sql`insert into stream.takedown (code, artifact_id, details, name, email, relation)
      values (${code}, ${known?.id ?? null}, ${ask.details}, ${ask.name}, ${ask.email}, ${ask.relation})`;
    if (!known) {
      return { code, hidden: false };
    }
    const hide =
      used.mine < TAKEDOWNS_PER_DAY.email &&
      used.all < TAKEDOWNS_PER_DAY.everyone;
    await sql`insert into stream.report (artifact_id, visitor, reason, hid)
      values (${known.id}, ${`takedown:${code}`}, 'intimate', ${hide})`;
    // 同一份配方画出来的是同一张图，算副本；照着它改出来的也一起撤。
    const same = await sql<{ id: string }[]>`
      select b.id::text from stream.artifact a
      join stream.artifact b on b.factory = a.factory and b.genome = a.genome and b.id <> a.id
      where a.id = ${known.id} limit ${FAMILY}`;
    const others = hide
      ? [
          ...new Set([
            ...same.map((r) => r.id),
            ...(await family(sql, known.id)),
          ]),
        ].filter((id) => id !== known.id)
      : [];
    // 之前放回过的也重新撤下来，等人再看一次。
    await sql`
      insert into stream.moderation (artifact_id, reason, hidden_at)
      values (${known.id}, 'intimate', ${hide ? sql`now()` : null})
      on conflict (artifact_id) do update set
        reason = case when stream.moderation.reason = 'minor' then 'minor' else 'intimate' end,
        hidden_at = coalesce(stream.moderation.hidden_at, excluded.hidden_at),
        decision = case when stream.moderation.decision = 'removed' then 'removed' end`;
    if (others.length > 0) {
      await sql`
        insert into stream.moderation (artifact_id, reason, because, hidden_at)
        select k, 'intimate', ${known.id}, now() from unnest(${others}::uuid[]) k
        on conflict (artifact_id) do update set
          hidden_at = coalesce(stream.moderation.hidden_at, now())`;
    }
    if (!hide) {
      return { code, hidden: false };
    }
    await sql`update stream.takedown set hidden_at = now() where code = ${code}`;
    await seal(sql, [known.id, ...others]);
    return { code, hidden: true };
  } finally {
    await sql.end();
  }
}

export type OpenTakedown = {
  code: string;
  id: string | null;
  details: string;
  name: string;
  email: string;
  relation: string;
  due: Date;
};

/** 还没撤下来、也没处理完的申请，最急的在前。 */
export async function openTakedowns(): Promise<OpenTakedown[]> {
  const sql = db();
  try {
    // 在审核页点了“删除”或已经撤下来的，就不用再催。
    return await sql<OpenTakedown[]>`
      select t.code, t.artifact_id::text as id, t.details, t.name, t.email, t.relation, t.due_at as due
      from stream.takedown t
      left join stream.moderation m on m.artifact_id = t.artifact_id
      where t.hidden_at is null and t.closed_at is null and m.hidden_at is null
      order by t.due_at limit 100`;
  } finally {
    await sql.end();
  }
}

export async function closeTakedown(code: string): Promise<boolean> {
  const sql = db();
  try {
    const rows = await sql`update stream.takedown set closed_at = now()
      where code = ${code} and closed_at is null returning code`;
    return rows.length > 0;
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
};

/** 还没看的（或放回以后又有人举报的）排前面，最近决定过的在后面。 */
export async function loadCases(): Promise<{ open: Case[]; done: Case[] }> {
  const sql = db();
  try {
    const rows = await sql<(Case & { open: boolean })[]>`
      select m.artifact_id::text as id, m.hidden_at is not null as hidden, m.decision,
        (select json_agg(json_build_object('reason', x.reason, 'n', x.n) order by x.n desc)
          from (select reason, count(*)::int n from stream.report r
            where r.artifact_id = m.artifact_id group by reason) x) as reasons,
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

/** 放回：搬回公开的地方再露面。删除：再也不出现；锁着的那份留着当证据。跟着撤的后代一起处理。 */
export async function decide(id: string, decision: "restored" | "removed") {
  const sql = db();
  try {
    const rows = await sql<
      { id: string; bytes: Uint8Array | null; mime: string | null }[]
    >`
      select artifact_id::text as id, bytes, mime from stream.moderation
      where artifact_id = ${id} or (because = ${id} and decision is not distinct from (
        select p.decision from stream.moderation p where p.artifact_id = ${id}))`;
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
