// 打开网站时问一声“我是谁”：POST { visitor, fresh, look } → { visitor, kept?, ask? }
//   fresh：浏览器里没有编号，这个是刚起的。cookie 还在就换回原来的，连同攒下的东西。
//   ask：像是老用户，问不问他。规矩见 lib/stream/person/README.md。
import { after, NextResponse } from "next/server";
import {
  cookieOf,
  db,
  guess,
  keptBy,
  lookOf,
  remember,
  setCookie,
  VISITOR,
} from "@/lib/stream/person";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as {
    visitor?: unknown;
    fresh?: unknown;
    look?: unknown;
  } | null;
  const told = typeof body?.visitor === "string" ? body.visitor : "";
  if (!VISITOR.test(told)) {
    return NextResponse.json({ error: "bad visitor" }, { status: 400 });
  }
  const known = body?.fresh === true ? cookieOf(request) : null;
  const visitor = known ?? told;
  const look = lookOf(request, body?.look);
  const sql = db();
  try {
    const reply = known
      ? { visitor, kept: await keptBy(sql, visitor) }
      : body?.fresh === true
        ? { visitor, ask: (await guess(sql, visitor, look)).length > 0 }
        : { visitor };
    after(() =>
      remember(visitor, look).catch((error) =>
        console.error("[stream/me]", error)
      )
    );
    return NextResponse.json(reply, {
      headers: { "set-cookie": setCookie(visitor) },
    });
  } catch (error) {
    console.error("[stream/me]", error);
    return NextResponse.json({ error: "unavailable" }, { status: 503 });
  } finally {
    await sql.end();
  }
}
