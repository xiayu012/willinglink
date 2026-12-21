// Face ID / 指纹。POST { visitor, step, response? }
//   save-options → save：给这个编号存一把；open-options → open：用它认人，返回原来的编号和攒下的东西。
import { NextResponse } from "next/server";
import { db, keptBy, setCookie, VISITOR } from "@/lib/stream/person";
import {
  openOptions,
  openWith,
  save,
  saveOptions,
} from "@/lib/stream/person/passkey";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const text = await request.text();
  const body = (() => {
    try {
      return text.length > 20_000 ? null : JSON.parse(text);
    } catch {
      return null;
    }
  })();
  const visitor = typeof body?.visitor === "string" ? body.visitor : "";
  if (!VISITOR.test(visitor)) {
    return NextResponse.json({ error: "bad input" }, { status: 400 });
  }
  try {
    switch (body.step) {
      case "save-options":
        return NextResponse.json(await saveOptions(request, visitor));
      case "save":
        return NextResponse.json({
          ok: await save(request, visitor, body.response),
        });
      case "open-options":
        return NextResponse.json(await openOptions(request, visitor));
      case "open": {
        const owner = await openWith(request, visitor, body.response);
        if (!owner) {
          return NextResponse.json({ ok: false });
        }
        const sql = db();
        try {
          return NextResponse.json(
            { ok: true, visitor: owner, kept: await keptBy(sql, owner) },
            { headers: { "set-cookie": setCookie(owner) } }
          );
        } finally {
          await sql.end();
        }
      }
      default:
        return NextResponse.json({ error: "bad input" }, { status: 400 });
    }
  } catch (error) {
    console.error(
      "[stream/passkey]",
      error instanceof Error ? error.message.slice(0, 200) : ""
    );
    return NextResponse.json({ ok: false }, { status: 400 });
  }
}
