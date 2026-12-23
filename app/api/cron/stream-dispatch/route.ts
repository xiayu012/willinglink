// 每小时把出图队列往前推一次（老板 2026-12-23）。以前只有“画好一张的回调”和“有人下单”时才推，
// 每天额度用完停下以后，没人来就再也不动了。这里只推已经排着的单子，不新画任何东西。
import { dispatch } from "@/lib/stream/queue";

export const maxDuration = 60;

function authorized(request: Request): boolean {
  const secret = process.env.CRON_SECRET?.trim();
  if (!secret) {
    return process.env.NODE_ENV !== "production";
  }
  return request.headers.get("authorization") === `Bearer ${secret}`;
}

export async function GET(request: Request) {
  if (!authorized(request)) {
    return new Response("unauthorized", { status: 401 });
  }
  const sent = await dispatch().catch((error) => {
    console.error("[cron/stream-dispatch]", error);
    return -1;
  });
  return Response.json({ sent });
}
