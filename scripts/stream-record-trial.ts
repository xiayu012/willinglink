// 并排试的结果：推荐多看生产记录的那些批次，和原来的比，留下率、划走率差多少。只读，不算测试身份。
//   npx tsx scripts/stream-record-trial.ts
import { readFileSync } from "node:fs";
import postgres from "postgres";

const url =
  process.env.POSTGRES_URL ??
  /^POSTGRES_URL="?([^"\n]+)"?/m.exec(readFileSync(".env.local", "utf8"))?.[1];
const sql = postgres(url ?? "", {
  max: 1,
  connection: { default_transaction_read_only: true },
});

async function main() {
  // 同一张可能先后发过两次，只算最近一次发出之后的反应。
  const rows = await sql<
    {
      ranker: string;
      people: number;
      seen: number;
      kept: number;
      skip: number;
    }[]
  >`
    with one as (
      select s.ranker, s.visitor, s.artifact_id,
        bool_or(j.liked or j.saved or j.captured or j.shared) as kept,
        max(j.dwell_ms) < 450 as skipped
      from stream.served s join stream.judgment j
        on j.visitor = s.visitor and j.artifact_id = s.artifact_id and j.created_at >= s.created_at
      where s.ranker is not null and s.visitor not like 'robot%' and s.visitor not like 'claude-%'
      group by 1, 2, 3)
    select ranker, count(distinct visitor)::int people, count(*)::int seen,
      count(*) filter (where kept)::int kept,
      count(*) filter (where skipped and not kept)::int skip
    from one group by 1 order by 1`;
  // 留下率的误差范围（95%）：两边的范围还重叠，就还分不出高下。
  console.table(
    rows.map((r) => {
      const p = r.kept / r.seen;
      const z = 1.96;
      const mid = (p + (z * z) / (2 * r.seen)) / (1 + (z * z) / r.seen);
      const half =
        (z / (1 + (z * z) / r.seen)) *
        Math.sqrt((p * (1 - p)) / r.seen + (z * z) / (4 * r.seen * r.seen));
      const pct = (x: number) => `${(x * 100).toFixed(1)}%`;
      return {
        ranker: r.ranker,
        people: r.people,
        seen: r.seen,
        kept: pct(p),
        "kept range": `${pct(mid - half)} – ${pct(mid + half)}`,
        skipped: pct(r.skip / r.seen),
      };
    })
  );
  await sql.end();
}
main();
