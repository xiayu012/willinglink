import "server-only";

// 转成 API 格式的工作流和它的说明（fill.ts 的 Recipe）存在数据库，不进仓库。
import postgres from "postgres";
import type { ApiWorkflow, Recipe } from "./fill";

function db() {
  const url = process.env.POSTGRES_URL?.trim();
  if (!url) {
    throw new Error("Stream storage is unavailable");
  }
  return postgres(url, { max: 1, idle_timeout: 5 });
}

const cache = new Map<string, { api: ApiWorkflow; recipe: Recipe }>();

export async function loadComfyWorkflow(flow: string) {
  const hit = cache.get(flow);
  if (hit) {
    return hit;
  }
  const sql = db();
  try {
    const [row] = await sql<{ api: ApiWorkflow; recipe: Recipe }[]>`
      select api, recipe from stream.comfy_workflow where name = ${flow}`;
    if (row) {
      cache.set(flow, row);
    }
    return row ?? null;
  } finally {
    await sql.end();
  }
}
