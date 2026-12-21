// 密保题。POST { visitor, look } 出题；POST { visitor, look, quiz, picks } 两轮一起交。
import { NextResponse } from "next/server";
import { db, keptBy, lookOf, setCookie, VISITOR } from "@/lib/stream/person";
import { answerQuiz, quizFor } from "@/lib/stream/person/quiz";

export const dynamic = "force-dynamic";
export const maxDuration = 30;

const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;

export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as {
    visitor?: unknown;
    look?: unknown;
    quiz?: unknown;
    picks?: unknown;
  } | null;
  const visitor = typeof body?.visitor === "string" ? body.visitor : "";
  if (!VISITOR.test(visitor)) {
    return NextResponse.json({ error: "bad input" }, { status: 400 });
  }
  const look = lookOf(request, body?.look);
  try {
    if (body?.quiz === undefined) {
      return NextResponse.json({ quiz: await quizFor(visitor, look) });
    }
    const picks = Array.isArray(body.picks)
      ? body.picks
          .slice(0, 2)
          .map((p) =>
            Array.isArray(p)
              ? p.slice(0, 9).filter((id): id is string => typeof id === "string")
              : []
          )
      : [];
    if (typeof body.quiz !== "string" || !UUID.test(body.quiz)) {
      return NextResponse.json({ error: "bad input" }, { status: 400 });
    }
    const answer = await answerQuiz(visitor, look, body.quiz, picks);
    if (!("visitor" in answer)) {
      return NextResponse.json({ ok: false, again: answer.again });
    }
    const sql = db();
    try {
      return NextResponse.json(
        {
          ok: true,
          visitor: answer.visitor,
          kept: await keptBy(sql, answer.visitor),
        },
        { headers: { "set-cookie": setCookie(answer.visitor) } }
      );
    } finally {
      await sql.end();
    }
  } catch (error) {
    console.error("[stream/quiz]", error);
    return NextResponse.json({ error: "unavailable" }, { status: 503 });
  }
}
