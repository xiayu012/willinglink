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
  checkRows,
  gpuSetting,
  gpuTable,
  isImportToken,
  overview,
  readEndpoint,
  type Row,
  startRows,
} from "@/lib/stream/produce/batch";

export const maxDuration = 300;

type Body = {
  token?: string;
  action?: string;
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
    case "check":
      return NextResponse.json(await checkRows(rows));
    case "gpu": {
      const result = await applyGpu({
        gpu: String(body.gpu ?? ""),
        workers: Number(body.workers) || 1,
      });
      return NextResponse.json(result);
    }
    case "start":
      return NextResponse.json({ queued: await startRows(rows) });
    default:
      break;
  }
  return NextResponse.json({ error: "bad request" }, { status: 400 });
}
