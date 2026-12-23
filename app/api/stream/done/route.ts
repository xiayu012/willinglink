// RunPod 画好一张或一组（或失败）时回调这里：存图、结单，再把队列里下一批投出去。
// 口令是单号和出图服务密钥算出来的（lib/stream/queue.ts jobToken），对不上就不理。
import { timingSafeEqual } from "node:crypto";
import { after, NextResponse } from "next/server";
import { completeJobs, dispatch, jobToken } from "@/lib/stream/queue";

// 回话很快；多出来的时间留给回话以后的看图检查和投递。
export const maxDuration = 60;

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function sameToken(a: string, b: string) {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

export async function POST(request: Request) {
  const url = new URL(request.url);
  // 一单，或几单一起画时用逗号连起来的单号（顺序 = 出图服务回的图的顺序）。
  const job = url.searchParams.get("job") ?? "";
  const ids = job.split(",");
  const token = url.searchParams.get("t") ?? "";
  if (
    ids.length > 8 ||
    !ids.every((id) => UUID.test(id)) ||
    !sameToken(token, jobToken(job))
  ) {
    return NextResponse.json({ error: "forbidden" }, { status: 403 });
  }
  const body = (await request.json().catch(() => null)) as {
    status?: string;
    output?: unknown;
    error?: unknown;
    executionTime?: number;
    delayTime?: number;
  } | null;
  const ok = body?.status === "COMPLETED";
  if (!ok) {
    console.error("[stream/done]", job, body?.status, body?.error);
  }
  await completeJobs(ids, ok, body?.output, {
    execMs: Number(body?.executionTime) || undefined,
    delayMs: Number(body?.delayTime) || undefined,
    why: ok
      ? undefined
      : `RunPod 说 ${body?.status ?? "没回状态"}：${String(
          typeof body?.error === "string"
            ? body.error
            : JSON.stringify(body?.error ?? "")
        ).slice(0, 160)}`,
  });
  after(() =>
    dispatch().catch((error) => console.error("[stream/dispatch]", error))
  );
  return NextResponse.json({ ok: true });
}
