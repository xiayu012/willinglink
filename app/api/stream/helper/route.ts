// 右下角的客服机器人。POST { visitor, said: [{role, content}], onScreen }，返回 { text } 或 { full: true }。
import { NextResponse } from "next/server";
import { help } from "@/lib/stream/helper";
import { VISITOR } from "@/lib/stream/person";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;

export async function POST(request: Request) {
  const text = await request.text();
  const body = (() => {
    try {
      return text.length > 30_000 ? null : JSON.parse(text);
    } catch {
      return null;
    }
  })() as { visitor?: unknown; said?: unknown; onScreen?: unknown } | null;
  const visitor = typeof body?.visitor === "string" ? body.visitor : "";
  const said = Array.isArray(body?.said)
    ? body.said.flatMap((m: { role?: unknown; content?: unknown }) =>
        (m.role === "user" || m.role === "assistant") &&
        typeof m.content === "string" &&
        m.content.trim()
          ? [{ role: m.role, content: m.content }]
          : []
      )
    : [];
  if (!VISITOR.test(visitor) || said.at(-1)?.role !== "user") {
    return NextResponse.json({ error: "bad input" }, { status: 400 });
  }
  const onScreen =
    typeof body?.onScreen === "string" && UUID.test(body.onScreen)
      ? body.onScreen
      : null;
  try {
    return NextResponse.json(
      await help(visitor, said as Parameters<typeof help>[1], onScreen)
    );
  } catch (error) {
    console.error("[stream/helper]", (error as Error).message);
    return NextResponse.json({ error: "try again" }, { status: 502 });
  }
}
