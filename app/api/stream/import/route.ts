// 批量出图网页的后台接口（页面在 app/stream-import/[token]）。每次都带口令，口令不对一律当不存在。
// 筛查在服务器上做，页面没有任何参数能跳过或放宽它。
import { NextResponse } from "next/server";
import {
  gpuSetting,
  gpuTable,
  isImportToken,
  overview,
  type Row,
  runRows,
  setWorkers,
} from "@/lib/stream/produce/batch";

export const maxDuration = 300;

type Body = {
  token?: string;
  action?: string;
  rows?: Row[];
  workers?: number;
};

export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as Body | null;
  if (!body || !(await isImportToken(String(body.token ?? "")))) {
    return NextResponse.json({ error: "not found" }, { status: 404 });
  }
  const rows = Array.isArray(body.rows) ? body.rows : [];
  switch (body.action) {
    case "status": {
      const [view, gpus, setting] = await Promise.all([
        overview(),
        gpuTable(),
        gpuSetting(),
      ]);
      return NextResponse.json({ ...view, gpus, setting });
    }
    case "workers":
      await setWorkers(Number(body.workers));
      return NextResponse.json({ ok: true });
    case "run":
      return NextResponse.json(await runRows(rows));
    default:
      break;
  }
  return NextResponse.json({ error: "bad request" }, { status: 400 });
}
