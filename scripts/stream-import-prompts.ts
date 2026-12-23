// 批量导入提示词，排进 ComfyUI 出图队列（lib/stream/produce/import.ts）。
// 默认只检查、报数，不花出图的钱；加 --go 才真的排单。提示词原文不打印。
//   cd D:\WillingLink
//   npx vercel env run -e production -- npx tsx --conditions=react-server .worktrees/production-record/scripts/stream-import-prompts.ts --file <路径> --from 1 --to 200 [--go] [--flow lonecat-illu-v26.1] [--replace-negative]
// 反向词默认接在工作流自带的后面；--replace-negative 换掉自带的（这一批都换）。
import { readFileSync } from "node:fs";
import { importPrompts, type Row } from "../lib/stream/produce/import";

const arg = (name: string) => {
  const i = process.argv.indexOf(`--${name}`);
  return i > 0 ? process.argv[i + 1] : undefined;
};
const file = arg("file");
if (!file) {
  throw new Error("--file is required");
}
const rows = readFileSync(file, "utf8")
  .split(/\r?\n/)
  .filter((l) => l.trim())
  .map((l) => JSON.parse(l) as Row);
const from = Number(arg("from") ?? 1);
const to = Number(arg("to") ?? from + 199);
const go = process.argv.includes("--go");
const IMAGE_USD = Number(process.env.STREAM_COMFY_IMAGE_USD ?? 0.06);
const DAILY_USD = Number(process.env.STREAM_COMFY_DAILY_USD ?? 3);

const result = await importPrompts(rows, {
  from,
  to,
  go,
  flow: arg("flow"),
  replaceNegative: process.argv.includes("--replace-negative"),
});
console.log(
  JSON.stringify({
    ...result,
    estimatedUsd: Number((result.draw * IMAGE_USD).toFixed(2)),
    perDayUnderCurrentCap: Math.floor(DAILY_USD / IMAGE_USD),
    // 每天额度用完就停，第二天定时任务接着画；场记板的用户先画
    estimatedDays: Math.ceil(
      result.draw / Math.max(1, Math.floor(DAILY_USD / IMAGE_USD))
    ),
    mode: go ? "queued" : "dry run (nothing queued)",
  })
);
process.exit(0);
