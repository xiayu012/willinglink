// 数字和付费下载：
//   POST { visitor, ids }        还剩多少，这几张各要多少 → { left, costs }
//   POST { visitor, id, shown }  下载这张，按钮上写着 shown 美分 → Reply
// 规矩见 lib/stream/credit/README.md。
import { NextResponse } from "next/server";
import { download, look } from "@/lib/stream/credit";
import { VISITOR } from "@/lib/stream/person";

export const dynamic = "force-dynamic";

const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;
const isId = (v: unknown): v is string => typeof v === "string" && UUID.test(v);

export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as Record<
    string,
    unknown
  > | null;
  const visitor = typeof body?.visitor === "string" ? body.visitor : "";
  if (!VISITOR.test(visitor)) {
    return NextResponse.json({ error: "bad input" }, { status: 400 });
  }
  try {
    if (isId(body?.id)) {
      const shown = Number(body.shown);
      return NextResponse.json(
        await download(visitor, body.id, Number.isFinite(shown) ? shown : 0)
      );
    }
    const ids = Array.isArray(body?.ids) ? body.ids.filter(isId) : [];
    return NextResponse.json(await look(visitor, ids.slice(0, 60)));
  } catch (error) {
    console.error("[stream/credit]", error);
    return NextResponse.json({ error: "unavailable" }, { status: 503 });
  }
}
