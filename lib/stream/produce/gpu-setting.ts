import "server-only";

// 出图服务现在用哪种卡、同时派几单（批量出图网页上选的，存在 stream.setting）。
// 单独一个小文件：出图那边（../comfy/maker.ts）每次派活都要读，不能把整个批量后台连带进去。
import { db } from "../person";
import { MAX_WORKERS } from "./batch-plan";

export type GpuSetting = { gpu: string; workers: number };
let settingCache: { at: number; value: GpuSetting } | null = null;

export async function gpuSetting(): Promise<GpuSetting> {
  if (settingCache && Date.now() - settingCache.at < 60_000) {
    return settingCache.value;
  }
  const sql = db();
  try {
    const [row] = await sql<{ value: GpuSetting }[]>`
      select value from stream.setting where key = 'comfy_gpu'`;
    const value = {
      gpu: row?.value?.gpu ?? "4090",
      workers: Math.min(
        MAX_WORKERS,
        Math.max(1, Math.floor(Number(row?.value?.workers) || 1))
      ),
    };
    settingCache = { at: Date.now(), value };
    return value;
  } catch {
    return { gpu: "4090", workers: 1 };
  } finally {
    await sql.end();
  }
}

export function forgetGpuSetting() {
  settingCache = null;
}
