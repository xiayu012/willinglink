import "server-only";

import postgres from "postgres";

// 邻居签名页只读：社区名、发起人名、要决定的事、州。没有任何人的邮箱。
export type PublicPetition = { reference: string; organizer_name: string | null; community: string | null; items: string[]; state: string; kind: "hoa" | "condo"; mode: "meeting" | "letter"; deadline: string | null };

export async function loadPublicPetition(reference: string): Promise<PublicPetition | null> {
  const url = process.env.POSTGRES_URL?.trim();
  if (!url) return null;
  const sql = postgres(url, { max: 1, idle_timeout: 5 });
  try {
    const [row] = await sql<PublicPetition[]>`select reference, organizer_name, community, items, state, kind, mode, to_char(deadline,'YYYY-MM-DD') as deadline
      from fretgone.special_meeting_petition where reference=${reference} and stage <> 'closed'`;
    return row ?? null;
  } finally {
    await sql.end();
  }
}
