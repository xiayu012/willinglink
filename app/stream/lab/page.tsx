import type { Metadata } from "next";
import { labRows } from "@/lib/stream/recipe/store";
import { scoreJudgments, winRate } from "@/lib/stream/recipe/value";

// 面板：刷的判断价值有没有被提取出来、有没有被别人用上。
// 每个人只和自己比。给他看的图三种混在一起、外观一样：
// - 自己的：用他自己的料账组合出来的；- 池子：别人的判断造出来的；- 对照：随机。
// 胜率 = 抽一张「自己的」（或「池子」）和一张对照，前者更受他喜欢的概率。0.50 = 没用。
// 「被别人留下」= 用他的判断造出来的作品，被别人刷到并留下的次数（价值记在他名下）。

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "WillingLink lab",
  robots: { index: false, follow: false },
};

const WINDOW = 50;

type VisitorStats = {
  visitor: string;
  swipes: number;
  likes: number;
  mine: number | null;
  pool: number | null;
  poolSeen: number;
  windows: (number | null)[];
  credit: number;
  last: Date;
};

function pct(v: number | null) {
  return v == null ? "–" : v.toFixed(2);
}

export default async function LabPage() {
  let stats: VisitorStats[] = [];
  let error = "";
  try {
    const rows = await labRows();
    const byVisitor = new Map<string, typeof rows>();
    for (const row of rows) {
      const list = byVisitor.get(row.visitor) ?? [];
      list.push(row);
      byVisitor.set(row.visitor, list);
    }
    const credit = new Map<string, number>();
    stats = [...byVisitor.entries()].map(([visitor, list]) => {
      const scores = scoreJudgments(
        list.map((r) => ({
          artifactId: `${r.artifact_id}`,
          dwellMs: r.dwell_ms,
          liked: r.liked,
          saved: r.saved,
          shared: r.shared,
          revisited: r.revisited,
          captured: r.captured,
        }))
      );
      const scored = list.map((r) => ({
        arm: r.arm,
        score: scores.get(`${r.artifact_id}`) ?? 0,
      }));
      for (const r of list) {
        if (
          r.arm === "pool" &&
          r.maker &&
          (scores.get(`${r.artifact_id}`) ?? 0) > 0
        ) {
          credit.set(r.maker, (credit.get(r.maker) ?? 0) + 1);
        }
      }
      const windows: (number | null)[] = [];
      for (let i = 0; i < scored.length; i += WINDOW) {
        windows.push(winRate(scored.slice(i, i + WINDOW), "mine"));
      }
      return {
        visitor,
        swipes: list.length,
        likes: list.filter((r) => r.liked || r.saved).length,
        mine: winRate(scored, "mine"),
        pool: winRate(scored, "pool"),
        poolSeen: list.filter((r) => r.arm === "pool").length,
        windows,
        credit: 0,
        last: list[list.length - 1].created_at,
      };
    });
    for (const s of stats) {
      s.credit = credit.get(s.visitor) ?? 0;
    }
    stats.sort((a, b) => b.last.getTime() - a.last.getTime());
  } catch (e) {
    error = e instanceof Error ? e.message : String(e);
  }

  return (
    <main
      style={{
        fontFamily: "system-ui, sans-serif",
        padding: 16,
        maxWidth: 900,
        margin: "0 auto",
        color: "#111",
        background: "#fff",
        minHeight: "100vh",
      }}
    >
      <h1 style={{ fontSize: 22 }}>刷的价值</h1>
      <p style={{ color: "#555", lineHeight: 1.5 }}>
        每行是一个浏览器。你刷到的图混着三种，外观一样：用你自己的判断组合出来的（自己的）、别人的判断造出来摆在池子里的（池子）、随机的（对照）。
        胜率 = 抽一张「自己的」或「池子」和一张对照，前者更受你喜欢的概率，0.50
        表示没用。 「被别人留下」=
        用你的判断造出来的图，被别人刷到并留下的次数。
      </p>
      {error ? <p style={{ color: "#b00" }}>读取失败：{error}</p> : null}
      {stats.length === 0 && !error ? <p>还没有人刷过。</p> : null}
      <div style={{ overflowX: "auto" }}>
        <table
          style={{ borderCollapse: "collapse", fontSize: 14, width: "100%" }}
        >
          <thead>
            <tr style={{ textAlign: "left", borderBottom: "1px solid #ddd" }}>
              <th style={{ padding: 6 }}>浏览器</th>
              <th style={{ padding: 6 }}>刷了</th>
              <th style={{ padding: 6 }}>留下</th>
              <th style={{ padding: 6 }}>自己的胜率</th>
              <th style={{ padding: 6 }}>每 {WINDOW} 张一段</th>
              <th style={{ padding: 6 }}>池子胜率</th>
              <th style={{ padding: 6 }}>被别人留下</th>
              <th style={{ padding: 6 }}>最后一次</th>
            </tr>
          </thead>
          <tbody>
            {stats.map((s) => (
              <tr key={s.visitor} style={{ borderBottom: "1px solid #eee" }}>
                <td style={{ padding: 6, fontFamily: "monospace" }}>
                  {s.visitor.slice(0, 8)}
                </td>
                <td style={{ padding: 6 }}>{s.swipes}</td>
                <td style={{ padding: 6 }}>{s.likes}</td>
                <td style={{ padding: 6, fontWeight: 700 }}>{pct(s.mine)}</td>
                <td style={{ padding: 6 }}>{s.windows.map(pct).join(" → ")}</td>
                <td style={{ padding: 6 }}>
                  {pct(s.pool)}
                  <span style={{ color: "#888" }}> ({s.poolSeen} 张)</span>
                </td>
                <td style={{ padding: 6 }}>{s.credit}</td>
                <td style={{ padding: 6, whiteSpace: "nowrap" }}>
                  {s.last.toLocaleString("zh-CN", {
                    timeZone: "America/Los_Angeles",
                  })}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </main>
  );
}
