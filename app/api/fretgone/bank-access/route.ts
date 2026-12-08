import { cleanFields } from "@/lib/fretgone/bank-access/documents";
import { createPackage } from "@/lib/fretgone/bank-access/store";

export const runtime = "nodejs";

/** 表格全部选填：只存清洗后的字段，返回分享给其他董事的链接口令。不发任何邮件。 */
export async function POST(request: Request) {
  const fields = cleanFields(await request.json().catch(() => null));
  if (!fields) return Response.json({ error: "Some answers are too long or use characters the PDF can't print." }, { status: 400 });
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  try {
    const created = await createPackage(fields, ip);
    if (!created) return Response.json({ error: "Please try again tomorrow." }, { status: 429 });
    return Response.json({ key: created.publicKey }, { status: 201, headers: { "Cache-Control": "no-store" } });
  } catch {
    return Response.json({ error: "This service is temporarily unavailable." }, { status: 503 });
  }
}
