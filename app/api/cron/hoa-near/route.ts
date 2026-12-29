// 每天一次：给停下来的真用户对话打一个“离 HOA 多近”的数（lib/fretgone/brain/hoa-near.ts）。
import { markNearness } from "@/lib/fretgone/brain/hoa-near";

export const maxDuration = 60;

export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET?.trim();
  if (secret ? request.headers.get("authorization") !== `Bearer ${secret}` : process.env.NODE_ENV === "production") return new Response("unauthorized", { status: 401 });
  const marked = await markNearness().catch((e) => { console.warn("hoa near failed", e instanceof Error ? e.message.slice(0, 160) : "unknown"); return -1; });
  return Response.json({ marked });
}
