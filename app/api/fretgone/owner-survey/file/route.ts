import { openFile } from "@/lib/fretgone/owner-survey/files";

export const runtime = "nodejs";
export const maxDuration = 60;

export async function GET(request: Request) {
  const q = new URL(request.url).searchParams;
  try {
    const f = await openFile(q.get("key") || "", q.get("id") || "");
    if (!f) return new Response("This file is not on your page.", { status: 404 });
    // 一次交完最多 4.5 MB，分段送才放得下大的扫描件。
    let at = 0;
    const body = new ReadableStream<Uint8Array>({ pull(c) {
      if (at >= f.bytes.length) { c.close(); return; }
      c.enqueue(new Uint8Array(f.bytes.subarray(at, at + 262_144)));
      at += 262_144;
    } });
    return new Response(body, { headers: {
      "Content-Type": f.mime || "application/octet-stream", "X-Content-Type-Options": "nosniff", "Referrer-Policy": "no-referrer",
      "Content-Disposition": `${f.mime ? "inline" : "attachment"}; filename="${f.name.replace(/[^\w .()-]/g, "_")}"; filename*=UTF-8''${encodeURIComponent(f.name).replace(/['()*]/g, (c) => `%${c.charCodeAt(0).toString(16).toUpperCase()}`)}`,
      // 发起人可能收回，不让别处替他留着。
      "Cache-Control": "private, no-store",
    } });
  } catch (error) {
    console.error("Owner survey file failed:", error instanceof Error ? error.message : "error");
    return new Response("We could not open this file right now. Please try again in a minute.", { status: 503 });
  }
}
