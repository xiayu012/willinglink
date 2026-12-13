import { cookies, headers } from "next/headers";
import { notFound } from "next/navigation";
import postgres from "postgres";
import { readVid } from "@/lib/fretgone/visit";
import { loadPeople } from "@/workers/gmail/people.mjs";

// 只给我们自己看：这些天来的是谁。链接里的口令在库里（fretgone.people_token）。
// 打开这页的浏览器和网络自动记成"自己人"。
export const dynamic = "force-dynamic";
export const metadata = { title: "访客", robots: { index: false }, referrer: "no-referrer" as const };

const LABELS: Record<string, string> = { human: "真人", looked: "只看了看", team: "自己人", test: "测试", bot: "爬虫", unknown: "认不出（12 月 13 日以前）" };
const when = (t: number) => new Date(t).toLocaleString("zh-CN", { timeZone: "America/Los_Angeles", month: "numeric", day: "numeric", hour: "2-digit", minute: "2-digit" });

type Person = { id: string; label: string; reason: string; where: string; device: string; from: string; emails: string[]; phones: string[]; first: number; last: number; pages: number; seconds: number; did: { at: number; what: string }[] };

export default async function PeoplePage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const url = process.env.POSTGRES_URL?.trim();
  if (!url) notFound();
  const sql = postgres(url, { max: 4, idle_timeout: 5 });
  let people: Person[];
  try {
    const [row] = await sql`select token from fretgone.people_token where id = 1`;
    if (!row || row.token !== token) notFound();
    const jar = await cookies();
    const head = await headers();
    const vid = jar.get("fg_vid")?.value ?? readVid(head);
    const ip = head.get("x-real-ip");
    if (vid) await sql`insert into fretgone.team_key (kind, value, note) values ('vid', ${vid}, '打开过访客页') on conflict do nothing`;
    if (ip) await sql`insert into fretgone.team_key (kind, value, note) values ('ip', ${ip}, '打开过访客页') on conflict do nothing`;
    people = (await loadPeople(sql)) as Person[];
  } finally {
    await sql.end().catch(() => {});
  }
  const groups = ["human", "looked", "team", "test", "bot", "unknown"].map((label) => ({ label, list: people.filter((p) => p.label === label) }));
  return (
    <main className="mx-auto max-w-2xl px-4 py-8 text-sm leading-6">
      <h1 className="font-semibold text-xl">最近 30 天来的人</h1>
      <p className="opacity-70">{groups.map((g) => `${LABELS[g.label]} ${g.list.length}`).join(" · ")}</p>
      {groups.map((g) => (
        <details className="mt-6" key={g.label} open={g.label === "human"}>
          <summary className="cursor-pointer font-semibold text-base">{LABELS[g.label]}（{g.list.length}）</summary>
          {g.list.slice(0, 100).map((p) => (
            <article className="mt-3 rounded-lg border p-3" key={p.id}>
              <p className="font-medium">{p.emails[0] || p.phones[0] || p.where || "不知道从哪来"}</p>
              <p className="opacity-70">{[p.where, p.device, `${when(p.first)} 到 ${when(p.last)}`, p.seconds ? `停留 ${p.seconds} 秒` : "", p.reason].filter(Boolean).join(" · ")}</p>
              {p.from && <p className="break-all opacity-70">来自 {p.from}</p>}
              <ul>
                {p.did.slice(-10).map((d) => (
                  <li className="break-words" key={`${d.at}-${d.what}`}>{when(d.at)}　{d.what}</li>
                ))}
              </ul>
            </article>
          ))}
        </details>
      ))}
    </main>
  );
}
