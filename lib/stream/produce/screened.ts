// 批量图和场记板发布的图过没过文字检查，记在作品记录里；信息流只放记了 pass 的（../recipe/imports.ts）。
import "server-only";
import { COMFY_FACTORY } from "../comfy/genome";
import { db } from "../person";
import { IMPORT_OWNER } from "../queue";
import { screenPrompt } from "./import";

export async function markScreened(ids: string[], verdict: "pass" | "fail") {
  if (ids.length === 0) {
    return;
  }
  const sql = db();
  try {
    await sql`
      update stream.artifact
      set record = coalesce(record, '{"stages":[]}'::jsonb) || ${sql.json({ screened: verdict })}
      where id = any(${ids}::uuid[])`;
  } finally {
    await sql.end();
  }
}

/** 还没记过的（场记板刚发布的、检查被关掉那阵子批量画的）：补查一遍。检查出错的下次再查。 */
export async function screenImports() {
  const sql = db();
  let rows: { id: string; prompt: string | null; negative: string | null }[];
  try {
    rows = await sql`
      select a.id::text as id, a.genome->>'prompt' as prompt, a.genome->>'negative' as negative
      from stream.artifact a join stream.image i on i.artifact_id = a.id
      where (a.owner = ${IMPORT_OWNER} or exists (select 1 from stream.scene sc
          where sc.id = a.id and sc.published_at is not null))
        and a.factory = ${COMFY_FACTORY} and a.record->>'screened' is null
      -- 随机取，老是查不成的几张不会一直占着名额
      order by random()
      limit 20`;
  } finally {
    await sql.end();
  }
  await Promise.all(
    rows.map(async (r) => {
      const v = r.prompt
        ? (await screenPrompt(r.prompt, r.negative ?? "")).verdict
        : "skip";
      if (v === "draw" || v === "skip") {
        await markScreened([r.id], v === "draw" ? "pass" : "fail");
      }
    })
  );
}
