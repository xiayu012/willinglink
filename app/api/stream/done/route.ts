// RunPod 画好一张或一组（或失败）时回调这里：存图、结单，再把队列里下一批投出去。
// 口令是单号和出图服务密钥算出来的（lib/stream/queue.ts jobToken），对不上就不理。
import { timingSafeEqual } from "node:crypto";
import { after, NextResponse } from "next/server";
import { completeJobs, dispatch, jobTokens } from "@/lib/stream/queue";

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
    !jobTokens(job).some((candidate) => sameToken(token, candidate))
  ) {
    return NextResponse.json({ error: "forbidden" }, { status: 403 });
  }
  const body = (await request.json().catch(() => null)) as {
    status?: string;
    output?: unknown;
    error?: unknown;
    data?: {
      state?: string;
      output?: { assets?: { url?: string; mime?: string }[] };
      errorCode?: string;
      errorMessage?: string;
    };
  } | null;

  let ok = body?.status === "COMPLETED";
  let output = body?.output;
  if (url.searchParams.get("provider") === "spicy") {
    const asset = body?.data?.output?.assets?.[0];
    ok = body?.data?.state === "succeeded" && Boolean(asset?.url);
    if (ok && asset?.url) {
      try {
        const mediaUrl = new URL(asset.url);
        if (
          mediaUrl.protocol !== "https:" ||
          !(mediaUrl.hostname === "spicyapi.ai" || mediaUrl.hostname.endsWith(".spicyapi.ai"))
        ) throw new Error("untrusted media host");
        const response = await fetch(mediaUrl, { signal: AbortSignal.timeout(15_000) });
        const declaredSize = Number(response.headers.get("content-length") ?? 0);
        if (declaredSize > 10 * 1024 * 1024) throw new Error("image size out of range");
        const mime = (response.headers.get("content-type") ?? asset.mime ?? "").split(";")[0].toLowerCase();
        if (!response.ok || !["image/png", "image/jpeg", "image/webp"].includes(mime)) {
          throw new Error("invalid image response");
        }
        const bytes = new Uint8Array(await response.arrayBuffer());
        if (bytes.length === 0 || bytes.length > 10 * 1024 * 1024) {
          throw new Error("image size out of range");
        }
        output = { provider: "spicy", image: Buffer.from(bytes).toString("base64"), mime };
      } catch (error) {
        ok = false;
        console.error("[stream/done] spicy asset", job, error);
      }
    }
    if (!ok) console.error("[stream/done] spicy", job, body?.data?.state, body?.data?.errorCode);
  } else if (!ok) {
    console.error("[stream/done]", job, body?.status, body?.error);
  }
  await completeJobs(ids, ok, output);
  after(() =>
    dispatch().catch((error) => console.error("[stream/dispatch]", error))
  );
  return NextResponse.json({ ok: true });
}
