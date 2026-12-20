// 审核页用的：GET ?token=&id= 看被举报的图；POST { token, id, decision } 放回或删除，
// POST { token, close } 一份私密图申请处理完了。口令不对一律 404。
import { NextResponse } from "next/server";
import {
  caseImage,
  closeTakedown,
  decide,
  isReviewer,
} from "@/lib/stream/moderate";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;
const missing = () => new Response(null, { status: 404 });

export async function GET(request: Request) {
  const q = new URL(request.url).searchParams;
  const id = q.get("id") ?? "";
  if (!UUID.test(id) || !(await isReviewer(q.get("token") ?? ""))) {
    return missing();
  }
  const image = await caseImage(id);
  return image
    ? new Response(Buffer.from(image.bytes), {
        headers: {
          "content-type": image.mime,
          "cache-control": "private, no-store",
        },
      })
    : missing();
}

export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as Record<
    string,
    unknown
  > | null;
  const { token, id, decision, close } = body ?? {};
  if (typeof close === "string") {
    return typeof token === "string" &&
      (await isReviewer(token)) &&
      (await closeTakedown(close))
      ? NextResponse.json({ ok: true })
      : missing();
  }
  if (
    typeof token !== "string" ||
    typeof id !== "string" ||
    !UUID.test(id) ||
    (decision !== "restored" && decision !== "removed") ||
    !(await isReviewer(token))
  ) {
    return missing();
  }
  return (await decide(id, decision))
    ? NextResponse.json({ ok: true })
    : missing();
}
