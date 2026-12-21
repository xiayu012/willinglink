// 场记板的语音转文字。POST 一段录音（网址带 ?visitor=），返回 { text }；今天用完了返回 { full: true }。
// 录音只在转的那几秒经过这里，不存。
import { NextResponse } from "next/server";
import { lookOf, VISITOR } from "@/lib/stream/person";
import { hear } from "@/lib/stream/voice";

export const dynamic = "force-dynamic";
export const maxDuration = 30;

/** 浏览器录得出来的几种 */
const TYPES = new Set(["audio/webm", "audio/mp4", "audio/ogg"]);
/** 两分钟的录音用不到这么大 */
const MOST = 2_500_000;

export async function POST(request: Request) {
  const visitor = new URL(request.url).searchParams.get("visitor") ?? "";
  const type = (request.headers.get("content-type") ?? "").split(";")[0].trim();
  const long = Number(request.headers.get("content-length") ?? 0) > MOST;
  const audio =
    VISITOR.test(visitor) && TYPES.has(type) && !long
      ? new Uint8Array(await request.arrayBuffer())
      : null;
  if (!audio?.length || audio.length > MOST) {
    return NextResponse.json({ error: "bad input" }, { status: 400 });
  }
  try {
    const { net } = lookOf(request, undefined);
    const heard = await hear({ visitor, net }, audio, type);
    return NextResponse.json(
      heard.state === "ok" ? { text: heard.text } : { full: true }
    );
  } catch (error) {
    console.error("[stream/voice]", (error as Error).message);
    return NextResponse.json({ error: "try again" }, { status: 502 });
  }
}
