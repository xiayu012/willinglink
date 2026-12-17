// 举报一张公开的图：POST { visitor, id, reason }。见 lib/stream/moderate/README.md。
import { NextResponse } from "next/server";
import { reportWork } from "@/lib/stream/moderate";
import { isReason } from "@/lib/stream/moderate/reasons";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

const VISITOR = /^[a-z0-9-]{8,40}$/;
const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;

export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as Record<
    string,
    unknown
  > | null;
  const { visitor, id, reason } = body ?? {};
  if (
    typeof visitor !== "string" ||
    !VISITOR.test(visitor) ||
    typeof id !== "string" ||
    !UUID.test(id) ||
    !isReason(reason)
  ) {
    return NextResponse.json({ error: "bad input" }, { status: 400 });
  }
  try {
    const state = await reportWork(visitor, id, reason);
    return NextResponse.json(
      { state },
      { status: state === "unknown" ? 404 : 200 }
    );
  } catch (error) {
    console.error("[stream/report]", error);
    return NextResponse.json({ error: "unavailable" }, { status: 503 });
  }
}
