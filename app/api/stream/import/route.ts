// 批量出图网页的后台接口（页面在 app/stream-import/[token]）。每次都带口令，口令不对一律当不存在。
// 筛查在服务器上做，页面没有任何参数能跳过或放宽它。
import { NextResponse } from "next/server";
import {
  choose,
  type Goal,
  MAX_WORKERS,
} from "@/lib/stream/produce/batch-plan";
import {
  applyGpu,
  batchAction,
  checkRows,
  createBatch,
  gpuSetting,
  gpuTable,
  isImportToken,
  overview,
  readEndpoint,
  type Row,
  startRows,
} from "@/lib/stream/produce/batch";

export const maxDuration = 300;

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

type Body = {
  token?: string;
  action?: string;
  batch?: string;
  file?: string;
  first?: number;
  last?: number;
  rows?: Row[];
  gpu?: string;
  workers?: number;
  goal?: Goal;
  count?: number;
};

export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as Body | null;
  if (!body || !(await isImportToken(String(body.token ?? "")))) {
    return NextResponse.json({ error: "not found" }, { status: 404 });
  }
  const batch = UUID.test(body.batch ?? "") ? (body.batch as string) : null;
  const rows = Array.isArray(body.rows) ? body.rows : [];
  switch (body.action) {
    case "status": {
      const [view, gpus, setting, endpoint] = await Promise.all([
        overview(),
        gpuTable(),
        gpuSetting(),
        readEndpoint(),
      ]);
      return NextResponse.json({
        ...view,
        gpus,
        setting,
        endpoint,
        maxWorkers: MAX_WORKERS,
      });
    }
    case "suggest": {
      const gpus = await gpuTable();
      return NextResponse.json(
        choose(body.goal ?? "auto", Math.max(1, Number(body.count) || 1), gpus)
      );
    }
    case "create": {
      const first = Math.max(1, Math.floor(Number(body.first) || 1));
      const last = Math.max(first, Math.floor(Number(body.last) || first));
      const id = await createBatch(String(body.file ?? "file"), first, last);
      return NextResponse.json({ batch: id });
    }
    case "check":
      if (!batch) {
        break;
      }
      return NextResponse.json(await checkRows(batch, rows));
    case "gpu": {
      const result = await applyGpu({
        gpu: String(body.gpu ?? ""),
        workers: Number(body.workers) || 1,
      });
      return NextResponse.json(result);
    }
    case "start":
      if (!batch) {
        break;
      }
      return NextResponse.json({ queued: await startRows(batch, rows) });
    case "pause":
    case "resume":
    case "cancel":
    case "takedown":
      if (!batch) {
        break;
      }
      await batchAction(batch, body.action);
      return NextResponse.json({ ok: true });
  }
  return NextResponse.json({ error: "bad request" }, { status: 400 });
}
