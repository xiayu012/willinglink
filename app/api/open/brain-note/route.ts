import { markTold, waitingFor } from "@/lib/fretgone/brain/corrections";
import { readVid } from "@/lib/fretgone/visit";

// 页面来取“刚才哪句说错了”的更正。只认这个浏览器自己的编号，取不到别人的。
export const dynamic = "force-dynamic";
const none = () => Response.json({ notes: [] }, { headers: { "cache-control": "no-store" } });

export async function GET(request: Request) {
  const vid = readVid(request.headers);
  return vid ? Response.json({ notes: await waitingFor(`web:${vid}`) }, { headers: { "cache-control": "no-store" } }) : none();
}

/** 页面已经把话显示出来、也存好了，才来报一声。 */
export async function POST(request: Request) {
  const vid = readVid(request.headers);
  const body = (await request.json().catch(() => null)) as { told?: unknown } | null;
  const ids = (Array.isArray(body?.told) ? body.told : []).filter((x): x is number => Number.isInteger(x)).slice(0, 5);
  if (vid && ids.length) await markTold(`web:${vid}`, ids);
  return none();
}
