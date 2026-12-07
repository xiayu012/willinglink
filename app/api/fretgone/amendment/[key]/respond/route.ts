import { z } from "zod";
import { respond } from "@/lib/fretgone/amendment/store";

export const runtime = "nodejs";

const answer = z.object({
  unit: z.string().trim().min(1).max(60),
  name: z.string().trim().min(2).max(100),
  choice: z.enum(["support", "not_now", "question"]),
});

export async function POST(request: Request, { params }: { params: Promise<{ key: string }> }) {
  const { key } = await params;
  const parsed = answer.safeParse(await request.json().catch(() => null));
  if (!parsed.success || !/^[A-Za-z0-9_-]{16,40}$/.test(key)) {
    return Response.json({ error: "Enter your unit and name." }, { status: 400 });
  }
  try {
    const result = await respond(key, parsed.data);
    if (!result) return Response.json({ error: "This invitation was not found." }, { status: 404 });
    return Response.json({ ok: true }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return Response.json({ error: "Please try again later." }, { status: 503 });
  }
}
