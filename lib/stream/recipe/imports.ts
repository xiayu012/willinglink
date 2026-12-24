// 批量导入的图、场记板发布的图进公共信息流（两种都是老板的 ComfyUI 工作流画的）。
// 信息流原来只从旧的那个工厂（latent-v1）挑图，老板用自己工作流批量画的图（comfy，owner=__import）一张也挑不到。
// 只放过了文字检查的：作品记录里 screened='pass'（../produce/screened.ts 记）。
// 给浏览器的只有编号和图片地址，不带 genome：提示词不外传。
import "server-only";
import { COMFY_FACTORY } from "../comfy/genome";
import { db } from "../person";
import { IMPORT_OWNER } from "../queue";
import { hostedUrl } from "./image-host";

export type ImportCard = {
  id: string;
  factory: string;
  genome: null;
  src: string;
};

/**
 * 他还没看过的；看过但没秒划掉的，两小时后可以再来。20 分钟内发过的不再发。
 * visitor 为空是打开页面的头几张（还不知道是谁），随机拿。
 */
export async function importCards(
  visitor: string,
  limit: number
): Promise<ImportCard[]> {
  if (limit <= 0) {
    return [];
  }
  const sql = db();
  try {
    const rows = await sql<{ id: string }[]>`
      select a.id::text as id
      from stream.artifact a join stream.image i on i.artifact_id = a.id
      where a.factory = ${COMFY_FACTORY}
        and (
          (a.owner = ${IMPORT_OWNER} and a.record->>'screened' = 'pass')
          -- 场记板画的、本人点了 Publish 的也进公共信息流（2026-12-24 补：以前一张都刷不到）；
          -- 他自己的不再发给他自己
          or exists (select 1 from stream.scene sc where sc.id = a.id
            and sc.published_at is not null and sc.visitor <> ${visitor}))
        and not exists (select 1 from stream.moderation m where m.artifact_id = a.id and m.hidden_at is not null)
        and not exists (select 1 from stream.report r where r.artifact_id = a.id and r.visitor = ${visitor})
        and not exists (
          select 1 from stream.served s where s.visitor = ${visitor} and s.artifact_id = a.id
            and s.created_at > now() - interval '20 minutes')
        and (
          not exists (select 1 from stream.judgment j where j.visitor = ${visitor} and j.artifact_id = a.id)
          or (
            exists (select 1 from stream.judgment j where j.visitor = ${visitor} and j.artifact_id = a.id
              and (j.dwell_ms >= 1200 or j.liked or j.saved or j.captured))
            and not exists (select 1 from stream.served s where s.visitor = ${visitor} and s.artifact_id = a.id
              and s.created_at > now() - interval '2 hours')))
      order by exists (
          select 1 from stream.judgment j where j.visitor = ${visitor} and j.artifact_id = a.id),
        random()
      limit ${limit}`;
    return rows.map((r) => ({
      id: r.id,
      factory: COMFY_FACTORY,
      genome: null,
      src: hostedUrl(r.id) ?? `/api/stream/img/${r.id}`,
    }));
  } finally {
    await sql.end();
  }
}
