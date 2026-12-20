// 私密图删除申请：POST { id?, details, name, email, relation, consent, accurate }。不用账号。见 lib/stream/moderate/README.md。
import { NextResponse } from "next/server";
import { z } from "zod";
import { requestTakedown } from "@/lib/stream/moderate";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

const UUID = /[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}/i;
const form = z.object({
  id: z.string().max(60).optional(),
  details: z.string().trim().max(2000),
  name: z.string().trim().min(2).max(120),
  email: z.string().trim().email().max(254),
  relation: z.enum(["me", "agent"]),
  // 两句声明都要勾
  consent: z.literal(true),
  accurate: z.literal(true),
});

export async function POST(request: Request) {
  const parsed = form.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "bad input" }, { status: 400 });
  }
  const { id, details, name, email, relation } = parsed.data;
  // 直接点过来的带编号；自己粘图片地址的，编号就在地址里。
  const found = (id?.match(UUID) ?? details.match(UUID))?.[0] ?? null;
  if (!found && details.length < 10) {
    return NextResponse.json({ error: "which picture" }, { status: 400 });
  }
  try {
    return NextResponse.json(
      await requestTakedown({
        id: found?.toLowerCase() ?? null,
        details,
        name,
        email,
        relation,
      })
    );
  } catch (error) {
    console.error(
      "[stream/takedown]",
      error instanceof Error ? error.message : ""
    );
    return NextResponse.json({ error: "unavailable" }, { status: 503 });
  }
}
