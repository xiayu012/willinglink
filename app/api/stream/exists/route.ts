// 这台浏览器里记着的图（他做的、他记住的），服务器上还在不在。删掉的那些，页面就不再列出来。
// POST { ids: uuid[] }，返回 { have: uuid[] }。只读。
import { NextResponse } from "next/server";
import { db } from "@/lib/stream/person";

export const dynamic = "force-dynamic";

const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;

export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as {
    ids?: unknown;
  } | null;
  const ids = Array.isArray(body?.ids)
    ? [
        ...new Set(
          body.ids.filter(
            (v): v is string => typeof v === "string" && UUID.test(v)
          )
        ),
      ].slice(0, 500)
    : [];
  if (ids.length === 0) {
    return NextResponse.json({ have: [] });
  }
  const sql = db();
  try {
    const rows = await sql<{ id: string }[]>`
      select id::text from stream.artifact where id = any(${ids}::uuid[])`;
    return NextResponse.json({ have: rows.map((r) => r.id) });
  } catch {
    return NextResponse.json({ error: "unavailable" }, { status: 503 });
  } finally {
    await sql.end();
  }
}
