import "server-only";

// 进化闭环的存储：作品（基因原样存）和判断（每次看过一张的全部信号）。表见
// lib/db/migrations/manual/stream-evolve.sql。

import { randomUUID } from "node:crypto";
import postgres from "postgres";
import type { Arm, Child, Judged, Judgment } from "./breed";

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
    }));
    // 只接受确实是给这个人生产过的作品，别人伪造不了别人的判断。
    const ids = [...new Set(rows.map((r) => r.artifact_id))];
    const owned = await sql<{ id: string }[]>`
      select id from stream.artifact where id = any(${ids}::uuid[]) and owner = ${visitor}`;
    const ok = new Set(owned.map((r) => r.id));
    const valid = rows.filter((r) => ok.has(r.artifact_id));
    if (valid.length > 0) {
      await sql`
        insert into stream.judgment ${sql(valid, "visitor", "artifact_id", "dwell_ms", "velocity", "liked", "saved", "shared", "revisited")}`;
    }
  } finally {
    await sql.end();
  }
}

/** 这个人最近的判断，连同作品基因（繁殖用）。 */
export async function recentJudged<G>(
  visitor: string,
  limit = 200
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
        genome: G;
      }[]
    >`
      select j.artifact_id, j.dwell_ms, j.velocity, j.liked, j.saved, j.shared, j.revisited, a.genome
      from stream.judgment j join stream.artifact a on a.id = j.artifact_id
      where j.visitor = ${visitor} and a.owner = ${visitor}
      order by j.created_at desc limit ${limit}`;
    return rows.reverse().map((r) => ({
      artifactId: r.artifact_id,
      dwellMs: r.dwell_ms,
      velocity: r.velocity,
      liked: r.liked,
      saved: r.saved,
      shared: r.shared,
      revisited: r.revisited,
      genome: r.genome,
    }));
  } finally {
    await sql.end();
  }
}

export async function insertArtifacts<G>(
  visitor: string,
  factory: string,
  children: Child<G>[]
): Promise<{ id: string; genome: G; arm: Arm }[]> {
  const sql = db();
  try {
    // 编号在这里生成，一条语句批量写入，不用依赖返回顺序。
    const rows = children.map((c) => ({
      id: randomUUID(),
      genome: c.genome,
      parents: c.parents,
      arm: c.arm,
    }));
    await sql`
      insert into stream.artifact (id, factory, genome, parents, owner, arm)
      select x.id, ${factory}, x.genome, x.parents, ${visitor}, x.arm
      from jsonb_to_recordset(${sql.json(rows as unknown as postgres.JSONValue)})
        as x(id uuid, genome jsonb, parents uuid[], arm text)`;
    return rows.map((r) => ({ id: r.id, genome: r.genome, arm: r.arm }));
  } finally {
    await sql.end();
  }
}

/** 今天给这个人生产了几张，防止被刷爆。 */
export async function producedToday(visitor: string): Promise<number> {
  const sql = db();
  try {
    const [row] = await sql<{ n: number }[]>`
      select count(*)::int as n from stream.artifact
      where owner = ${visitor} and created_at > now() - interval '1 day'`;
    return row?.n ?? 0;
  } finally {
    await sql.end();
  }
}

export type LabRow = {
  visitor: string;
  arm: Arm;
  dwell_ms: number;
  liked: boolean;
  saved: boolean;
  shared: boolean;
  revisited: boolean;
  artifact_id: string;
  created_at: Date;
  first_seen: Date;
};

/** 实验面板用：每个人按时间排好的全部判断。 */
export async function labRows(): Promise<LabRow[]> {
  const sql = db();
  try {
    return await sql<LabRow[]>`
      select j.visitor, a.arm, j.dwell_ms, j.liked, j.saved, j.shared, j.revisited, j.artifact_id, j.created_at,
             min(j.created_at) over (partition by j.visitor) as first_seen
      from stream.judgment j join stream.artifact a on a.id = j.artifact_id and a.owner = j.visitor
      where j.created_at > now() - interval '60 days'
      order by j.visitor, j.created_at`;
  } finally {
    await sql.end();
  }
}
