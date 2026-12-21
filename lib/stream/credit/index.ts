import "server-only";

// 数字和付费下载。规矩见 README.md。
import { db, type Sql } from "../person";
import { CREATOR_FEE, GIFT, LINK_FEE, SCENE_FEE } from "./prices";

/** 同一个人的扣钱一件一件来：连点两下、开两个窗口，也不会扣两次或扣成负的。用在事务里。 */
const oneAtATime = (sql: Sql, visitor: string) =>
  sql`select pg_advisory_xact_lock(hashtextextended(${`credit:${visitor}`}, 0))`;

/**
 * 还剩多少，从下载和场记板的记录里算。
 * 场记板的只算画成的和正在画的；刚记下、还没排上队的先占着，30 秒没排上就不算。
 */
async function leftOf(sql: Sql, visitor: string): Promise<number> {
  const [row] = await sql<{ spent: number }[]>`
    select (
      (select coalesce(sum(cents), 0) from stream.download
        where visitor = ${visitor} and paid = 'gift')
      + (select coalesce(sum(s.cents), 0) from stream.scene s
        left join stream.job j on j.artifact_id = s.id
        where s.visitor = ${visitor} and (j.status in ('queued', 'running', 'done')
          or (j.id is null and s.created_at > now() - interval '30 seconds')))
    )::int as spent`;
  return Math.max(0, GIFT - row.spent);
}

type Work = {
  id: string;
  /** 用场记板做它的人 */
  maker: string | null;
  published: boolean;
  had: boolean;
};

/** 撤下来的、没有图的不在结果里。 */
const works = (sql: Sql, visitor: string, ids: string[]) =>
  sql<Work[]>`
    select a.id::text, s.visitor as maker, s.published_at is not null as published,
      exists (select 1 from stream.download d
        where d.visitor = ${visitor} and d.artifact_id = a.id) as had
    from stream.artifact a
    join stream.image i on i.artifact_id = a.id
    left join stream.scene s on s.id = a.id
    where a.id = any(${ids}::uuid[])
      and not exists (select 1 from stream.moderation m
        where m.artifact_id = a.id and m.hidden_at is not null)`;

function costOf(work: Work, visitor: string): number {
  if (work.had || work.maker === visitor) {
    return 0;
  }
  return LINK_FEE + (work.maker ? CREATOR_FEE : 0);
}

/** 他还剩多少，这几张各要多少。 */
export async function look(visitor: string, ids: string[]) {
  const sql = db();
  try {
    const left = await leftOf(sql, visitor);
    const found = ids.length > 0 ? await works(sql, visitor, ids) : [];
    return {
      left,
      costs: Object.fromEntries(found.map((w) => [w.id, costOf(w, visitor)])),
    };
  } finally {
    await sql.end();
  }
}

export type Reply = {
  /** ok：给他存；short：不够；price：跟他看到的价钱不一样，没扣；gone：没有这张了 */
  state: "ok" | "short" | "price" | "gone";
  left: number;
  cents: number;
};

/** 他点了下载。shown 是按钮上写的价钱：真要的比这个多，就不扣，先告诉他。 */
export async function download(
  visitor: string,
  id: string,
  shown: number
): Promise<Reply> {
  const sql = db();
  try {
    return (await sql.begin(async (tx) => {
      const t = tx as unknown as Sql;
      await oneAtATime(t, visitor);
      const left = await leftOf(t, visitor);
      const [work] = await works(t, visitor, [id]);
      // 别人没发布的不给；收回去了、但他下载过的，还给。
      if (
        !work ||
        (work.maker &&
          work.maker !== visitor &&
          !work.published &&
          !work.had)
      ) {
        return { state: "gone", left, cents: 0 };
      }
      const cents = costOf(work, visitor);
      if (cents === 0) {
        return { state: "ok", left, cents };
      }
      if (cents > shown) {
        return { state: "price", left, cents };
      }
      if (cents > left) {
        return { state: "short", left, cents };
      }
      await t`insert into stream.download (visitor, artifact_id, cents)
        values (${visitor}, ${id}, ${cents})`;
      return { state: "ok", left: left - cents, cents };
    })) as Reply;
  } finally {
    await sql.end();
  }
}

/** 够不够再画一张。听他说话要花钱，先看一眼。 */
export async function canDraw(visitor: string): Promise<boolean> {
  return (await look(visitor, [])).left >= SCENE_FEE;
}

/** 记下他要画的这一张，连同价钱。不够就不记，返回 false。 */
export async function chargeScene(scene: {
  id: string;
  visitor: string;
  source: string | null;
  words: string;
  about: "this" | "new";
}): Promise<boolean> {
  const sql = db();
  try {
    return await sql.begin(async (tx) => {
      const t = tx as unknown as Sql;
      await oneAtATime(t, scene.visitor);
      if ((await leftOf(t, scene.visitor)) < SCENE_FEE) {
        return false;
      }
      const row = { ...scene, cents: SCENE_FEE };
      await t`insert into stream.scene ${t(row, "id", "visitor", "source", "words", "about", "cents")}
        on conflict (id) do nothing`;
      return true;
    });
  } finally {
    await sql.end();
  }
}
