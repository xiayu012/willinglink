import { markTold, waitingFor } from "@/lib/fretgone/brain/corrections";
import { dueSaid, makeTestDue } from "@/lib/fretgone/brain/due-step";
import { readTeam, readVid } from "@/lib/fretgone/visit";
import { askDueStep } from "@/workers/gmail/due-step-call.mjs";

// 页面来取“刚才哪句说错了”的更正。只认这个浏览器自己的编号，取不到别人的。
export const dynamic = "force-dynamic";
export const maxDuration = 300;
const none = () => Response.json({ notes: [] }, { headers: { "cache-control": "no-store" } });

export async function GET(request: Request) {
  const vid = readVid(request.headers);
  if (!vid) return none();
  const key = `web:${vid}`;
  const url = new URL(request.url);
  // 团队测试（?bare=1 加团队 cookie）看“信到期”那一步得出的话；?due=<案号> 不等 14 天，当场生成待办并走一步。
  const trial = readTeam(request.headers) && url.searchParams.get("bare") === "1";
  const ref = url.searchParams.get("due") ?? "";
  let ran: { made: number | null; words: string } | undefined;
  if (trial && /^[a-z0-9]{6,12}$/.test(ref)) {
    const id = await makeTestDue(key, ref);
    ran = { made: id ?? null, words: id ? await askDueStep({ vid, id, base: url.origin }).catch(() => "") : "" };
  }
  return Response.json({ notes: await waitingFor(key), ...(trial ? { said: await dueSaid(key), ...(ran ? { ran } : {}) } : {}) }, { headers: { "cache-control": "no-store" } });
}

/** 页面已经把话显示出来、也存好了，才来报一声。 */
export async function POST(request: Request) {
  const vid = readVid(request.headers);
  const body = (await request.json().catch(() => null)) as { told?: unknown } | null;
  const ids = (Array.isArray(body?.told) ? body.told : []).filter((x): x is number => Number.isInteger(x)).slice(0, 5);
  if (vid && ids.length) await markTold(`web:${vid}`, ids);
  return none();
}
