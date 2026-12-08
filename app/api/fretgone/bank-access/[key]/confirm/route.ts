import { addConfirmation } from "@/lib/fretgone/bank-access/store";

export const runtime = "nodejs";
const ok = (s: unknown, max: number, min = 0): s is string =>
  typeof s === "string" && s.trim().length >= min && s.trim().length <= max && !/[\x00-\x1f\x7f]/.test(s) && !/[^\x20-\x7e\xa0-\xff‘’]/u.test(s);

export async function POST(request: Request, { params }: { params: Promise<{ key: string }> }) {
  const { key } = await params;
  const body = await request.json().catch(() => null);
  if (!/^[A-Za-z0-9_-]{16,40}$/.test(key) || !body || !ok(body.name, 100, 2) || !ok(body.title ?? "", 60) || body.agree !== true) {
    return Response.json({ error: "Enter your full name and check the box." }, { status: 400 });
  }
  try {
    const result = await addConfirmation(key, body.name.trim(), String(body.title ?? "").trim());
    if (result === "missing") return Response.json({ error: "This package no longer exists." }, { status: 404 });
    if (result === "full") return Response.json({ error: "This package already has the maximum number of confirmations." }, { status: 409 });
    if (result === "duplicate") return Response.json({ error: "Someone with this name has already confirmed." }, { status: 409 });
    return Response.json({ ok: true }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return Response.json({ error: "This service is temporarily unavailable." }, { status: 503 });
  }
}
