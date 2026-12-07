import { ownerView } from "@/lib/fretgone/amendment/store";

export const runtime = "nodejs";

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const token = request.headers.get("x-owner-token") || "";
  if (!/^[0-9a-f-]{36}$/.test(id) || !token) return Response.json({ error: "Not found." }, { status: 404 });
  try {
    const view = await ownerView(id, token);
    if (!view) return Response.json({ error: "Not found." }, { status: 404 });
    return Response.json(view, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return Response.json({ error: "Please try again later." }, { status: 503 });
  }
}
