import { buildStatuses } from "@/lib/fretgone/brain/builds";

// 页面查“替我开发的东西好了没”。凭条（编号加签名）对不上就什么也不给。
// 路径别用 build/：.gitignore 里的 build 会把它整个忽略掉（2026-12-20 第一次上线就是这样 404 的）。
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const q = new URL(request.url).searchParams;
  const [s] = await buildStatuses([{ id: Number(q.get("id")), key: q.get("key") ?? "", at: Number(q.get("at")) || Date.now(), what: "" }]);
  return Response.json(s ?? {}, { headers: { "cache-control": "no-store" } });
}
