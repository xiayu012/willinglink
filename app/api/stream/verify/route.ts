// 查一张图是不是我们画的（加州 AI 透明法要的免费查验，不用账号）。见 lib/stream/mark/README.md。
//   POST 表单 image=<图片文件>，或 JSON { "url": "https://..." } → { ours, found, provider, system, version, action, created_at, id }
//   POST JSON { "id", "right": true|false } → 他觉得查得对不对，只记这一句。
import { lookup } from "node:dns/promises";
import { isIP } from "node:net";
import { NextResponse } from "next/server";
import postgres from "postgres";
import { verifyImage } from "@/lib/stream/mark";

export const dynamic = "force-dynamic";
export const maxDuration = 30;

const MOST = 20 * 1024 * 1024;
const open = { "access-control-allow-origin": "*" };
const say = (error: string, status: number) =>
  NextResponse.json({ error }, { status, headers: open });

/** 内网和本机的地址不去取。 */
function inside(ip: string) {
  return isIP(ip) === 4
    ? /^(0|10|127|169\.254|192\.168|172\.(1[6-9]|2\d|3[01])|100\.(6[4-9]|[7-9]\d|1[01]\d|12[0-7])|22[4-9]|2[3-5]\d)\./.test(
        ip
      )
    : !/^2|^3/.test(ip) || /^2002:|^2001:0?:/.test(ip);
}

async function fetchImage(address: string): Promise<Uint8Array | null> {
  const url = URL.canParse(address) ? new URL(address) : null;
  if (url?.protocol !== "https:" || url.port || url.username) {
    return null;
  }
  const found = await lookup(url.hostname, { all: true }).catch(() => []);
  if (found.length === 0 || found.some((a) => inside(a.address))) {
    return null;
  }
  const res = await fetch(url, {
    redirect: "error",
    signal: AbortSignal.timeout(10_000),
  }).catch(() => null);
  if (!(res?.ok && res.body)) {
    return null;
  }
  const parts: Uint8Array[] = [];
  let size = 0;
  for await (const part of res.body as unknown as AsyncIterable<Uint8Array>) {
    size += part.length;
    if (size > MOST) {
      return null;
    }
    parts.push(part);
  }
  return Buffer.concat(parts);
}

async function keepFeedback(id: string, right: boolean) {
  const url = process.env.POSTGRES_URL?.trim();
  if (!url) {
    return;
  }
  const sql = postgres(url, { max: 1, idle_timeout: 5 });
  try {
    await sql`insert into fretgone.site_feedback (message, page)
      values (${`Picture check was ${right ? "right" : "wrong"}: ${id}`}, '/verify')`;
  } finally {
    await sql.end();
  }
}

export function OPTIONS() {
  return new Response(null, {
    headers: { ...open, "access-control-allow-headers": "content-type" },
  });
}

export async function POST(request: Request) {
  try {
    let bytes: Uint8Array | null = null;
    if (request.headers.get("content-type")?.includes("multipart/form-data")) {
      const file = (await request.formData()).get("image");
      bytes =
        file instanceof File && file.size <= MOST
          ? new Uint8Array(await file.arrayBuffer())
          : null;
    } else {
      const body = (await request.json().catch(() => null)) as {
        url?: unknown;
        id?: unknown;
        right?: unknown;
      } | null;
      if (typeof body?.right === "boolean") {
        const id =
          typeof body.id === "string" && /^[0-9a-f-]{36}$/.test(body.id)
            ? body.id
            : "not ours";
        await keepFeedback(id, body.right);
        return NextResponse.json({ ok: true }, { headers: open });
      }
      bytes = typeof body?.url === "string" ? await fetchImage(body.url) : null;
    }
    if (!bytes?.length) {
      return say(
        "Send an image file as 'image', or a JSON body with an https 'url' of an image, up to 20 MB.",
        400
      );
    }
    return NextResponse.json(await verifyImage(bytes), { headers: open });
  } catch (error) {
    const text = error instanceof Error ? error.message : "";
    if (/unsupported image|corrupt|Input (buffer|image)|pixel limit/i.test(text)) {
      return say("That file is not an image we can read.", 400);
    }
    console.error("[stream/verify]", text);
    return say("Unavailable. Try again in a minute.", 503);
  }
}
