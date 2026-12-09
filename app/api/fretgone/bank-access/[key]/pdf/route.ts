import { buildPackage } from "@/lib/fretgone/bank-access/documents";
import { packagePdf } from "@/lib/fretgone/bank-access/pdf";
import { recordStep } from "@/lib/fretgone/funnel";
import { loadPackage } from "@/lib/fretgone/bank-access/store";

export const runtime = "nodejs";

export async function GET(_request: Request, { params }: { params: Promise<{ key: string }> }) {
  const { key } = await params;
  const pkg = /^[A-Za-z0-9_-]{16,40}$/.test(key) ? await loadPackage(key).catch(() => null) : null;
  if (!pkg) return new Response("Not found", { status: 404 });
  void recordStep("board_meeting", "pdf_download", key);
  const bytes = await packagePdf(buildPackage(pkg.fields), pkg.confirmations.map((c) => ({
    name: c.name, title: c.title, signedAt: new Date(c.created_at).toISOString().replace("T", " ").slice(0, 16) + " UTC",
  })));
  return new Response(Buffer.from(bytes), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": 'attachment; filename="bank-package.pdf"',
      "Cache-Control": "no-store",
      "X-Robots-Tag": "noindex",
    },
  });
}
