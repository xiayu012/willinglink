import { sqlClient } from "@/lib/fretgone/emergency/store";

export const dynamic = "force-dynamic";

// 本人链接里的 ?c= → 只给州和房产类型（用来预选），别的档案内容不出接口。
export async function GET(request: Request) {
  const token = new URL(request.url).searchParams.get("c") ?? "";
  if (!/^[A-Za-z0-9_-]{8,24}$/.test(token) || !process.env.POSTGRES_URL) return Response.json({});
  const sql = sqlClient();
  try {
    const [row] = await sql<{ state: string | null; kind: string | null }[]>`select profile->>'state' as state, profile->>'property_type' as kind from fretgone.community_profile where token=${token}`.catch(() => []);
    return Response.json({ state: row?.state ?? null, kind: row?.kind ?? null });
  } finally {
    await sql.end();
  }
}
