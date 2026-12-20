// 老板自己看的相册（app/stream-album/[token]）。
// 只有点了“发布”的作品才给看图和原话；没发布的只算进数字（老板 2026-12-19）。
// 例外：机器看出疑点或被举报而撤下的，没发布的也给看，等他决定（老板 2026-12-20）。
import "server-only";
import postgres from "postgres";
import { type Case, loadCases } from "../moderate";
import { hostedUrl } from "../recipe/image-host";
import { allWordsOfWork } from "../record";

function db() {
  const url = process.env.POSTGRES_URL?.trim();
  if (!url) {
    throw new Error("Stream storage is unavailable");
  }
  return postgres(url, { max: 1, idle_timeout: 5 });
}

/** 自己人测试用的编号，不算用户 */
const TESTERS = "^(claude|robot)-";
/** 24GB 显卡按需服务一秒多少钱（RunPod 标价，没算用量折扣） */
const USD_PER_SECOND = 0.000_31;
/** 一页多少张 */
const PAGE = 150;

export type Shot = {
  id: string;
  src: string;
  /** 他当时说的话 */
  words: string;
  /** 这是第几次改出来的，0 是最初那张 */
  step: number;
  /** 最初那张是对着信息流里别的图改出来的 */
  borrowed: boolean;
  at: string;
};
/** 一次创作：从一张图开始，一路改下来，只有发布了的那几张，从早到晚 */
export type Work = { root: string; shots: Shot[] };

export async function loadAlbum(
  before: Date | null
): Promise<{ works: Work[]; next: string | null }> {
  const sql = db();
  try {
    const rows = await sql<
      {
        id: string;
        words: string;
        root: string;
        step: number;
        borrowed: boolean;
        at: Date;
      }[]
    >`
      with recursive shown as (
        select s.id, s.words, s.source, s.about, s.visitor, s.created_at, s.published_at
        from stream.scene s
        join stream.image i on i.artifact_id = s.id
        where s.published_at is not null and s.visitor !~ ${TESTERS}
          and not exists (select 1 from stream.moderation m
            where m.artifact_id = s.id and m.hidden_at is not null)
          and ${before ? sql`s.published_at < ${before}` : sql`true`}
        order by s.published_at desc limit ${PAGE}
      ), line as (
        select id as leaf, id, source, about, visitor, 0 as step from shown
        union all
        select line.leaf, p.id, p.source, p.about, p.visitor, line.step + 1
        from line join stream.scene p on p.id = line.source and p.visitor = line.visitor
        where line.about = 'this' and line.step < 100
      )
      select shown.id::text, coalesce(shown.words, '') as words,
        l.id::text as root, l.step, l.about = 'this' as borrowed, shown.published_at as at
      from shown join lateral (
        select id, step, about from line where leaf = shown.id order by step desc limit 1
      ) l on true
      order by shown.published_at desc`;
    const works = new Map<string, Work>();
    for (const row of rows) {
      const work = works.get(row.root) ?? { root: row.root, shots: [] };
      work.shots.unshift({
        id: row.id,
        src: hostedUrl(row.id) ?? `/api/stream/img/${row.id}`,
        words: row.words,
        step: row.step,
        borrowed: row.borrowed,
        at: row.at.toISOString(),
      });
      works.set(row.root, work);
    }
    for (const work of works.values()) {
      work.shots.sort((a, b) => a.step - b.step || a.at.localeCompare(b.at));
    }
    return {
      works: [...works.values()],
      next:
        rows.length === PAGE ? (rows.at(-1)?.at.toISOString() ?? null) : null,
    };
  } finally {
    await sql.end();
  }
}

/** 撤下来、等他决定的一张。said 是用户的原话，没人说话的（自动画的）是空的；prompt 是交给机器的那句。 */
export type TakenDown = Case & { said: string | null; prompt: string };

export async function loadTakenDown(): Promise<TakenDown[]> {
  const cases = (await loadCases()).open.filter((c) => c.hidden);
  if (cases.length === 0) {
    return [];
  }
  const sql = db();
  try {
    const rows = await sql<
      {
        id: string;
        factory: string;
        genome: unknown;
        said: string | null;
      }[]
    >`
      select a.id::text, a.factory, a.genome, s.words as said
      from stream.artifact a left join stream.scene s on s.id = a.id
      where a.id = any(${cases.map((c) => c.id)}::uuid[])`;
    return cases.map((c) => {
      const row = rows.find((r) => r.id === c.id);
      return {
        ...c,
        said: row?.said ?? null,
        prompt: row ? allWordsOfWork(row) : "",
      };
    });
  } finally {
    await sql.end();
  }
}

export type Today = {
  people: number;
  pictures: number;
  edits: number;
  published: number;
  usd: number;
};

/** 加州时间今天的几个数。没发布的也算在内，只有数，没有内容。 */
export async function loadToday(): Promise<Today> {
  const sql = db();
  try {
    const [row] = await sql<Today[]>`
      with day as (
        select date_trunc('day', now() at time zone 'America/Los_Angeles')
          at time zone 'America/Los_Angeles' as start
      ), said as (
        select s.* from stream.scene s, day
        where s.created_at >= day.start and s.visitor !~ ${TESTERS}
      )
      select
        (select count(distinct visitor)::int from said) as people,
        (select count(*)::int from said join stream.image i on i.artifact_id = said.id) as pictures,
        (select count(*)::int from said where about = 'this') as edits,
        (select count(*)::int from stream.scene s, day
          where s.published_at >= day.start and s.visitor !~ ${TESTERS}) as published,
        (select coalesce(sum(extract(epoch from j.finished_at - j.started_at)), 0)::float8 * ${USD_PER_SECOND}::float8
          from stream.job j, day
          where j.kind = 'comfy' and j.status = 'done' and j.finished_at >= day.start) as usd`;
    return row;
  } finally {
    await sql.end();
  }
}
