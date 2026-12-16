// 通用生产记录的检查：把生产库里每一件作品都读成记录，再还原成配方，和原来的逐字比对。只读，不写库。
//   npx tsx scripts/stream-record-check.ts
import { readFileSync } from "node:fs";
import { isDeepStrictEqual } from "node:util";
import postgres from "postgres";
import { genomeFrom, recordOf, type WorkRow } from "../lib/stream/record";
import { readRecord } from "../lib/stream/record/format";

const url =
  process.env.POSTGRES_URL ??
  /^POSTGRES_URL="?([^"\n]+)"?/m.exec(readFileSync(".env.local", "utf8"))?.[1];
const sql = postgres(url ?? "", {
  max: 1,
  connection: { default_transaction_read_only: true },
});

async function main() {
  const tally: Record<string, Record<string, number>> = {};
  const bad: string[] = [];
  const rows = sql<(WorkRow & { hasRecord: boolean })[]>`
    select a.id::text, a.factory, a.genome, a.parents::text[] as parents, s.about,
      to_jsonb(a)->'record' as record
    from stream.artifact a left join stream.scene s on s.id = a.id`.cursor(500);
  for await (const batch of rows) {
    for (const row of batch) {
      const record = recordOf(row);
      const ok =
        record !== null &&
        readRecord(JSON.parse(JSON.stringify(record))) !== null &&
        isDeepStrictEqual(genomeFrom(record), row.genome);
      const key = `${row.factory} ${readRecord(row.record) ? "stored" : "converted"} ${record?.origin ?? "-"}`;
      tally[key] ??= { ok: 0, bad: 0 };
      tally[key][ok ? "ok" : "bad"] += 1;
      if (!ok) {
        bad.push(row.id);
      }
    }
  }
  console.table(tally);
  console.log(bad.length === 0 ? "all match" : `bad: ${bad.slice(0, 10)}`);
  await sql.end();
  process.exitCode = bad.length === 0 ? 0 : 1;
}
main();
