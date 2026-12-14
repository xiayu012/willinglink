import type { Metadata } from "next";
import { evolvedWinRate, scoreJudgments } from "@/lib/stream/evolve/breed";
import { labRows } from "@/lib/stream/evolve/store";

// 实验面板：「刷就是生产」成不成立，只看一个数——进化组胜率。
// 每个人只和自己比：他刷到的作品里，从他自己留下的基因繁殖出来的（进化组），
// 比随机对照组更受他喜欢的概率。0.50 = 没用；越刷越高 = 他的刷真的在生产。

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
  overall: number | null;
  windows: (number | null)[];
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
    stats = [...byVisitor.entries()].map(([visitor, list]) => {
      const judgments = list.map((r) => ({
        artifactId: `${r.artifact_id}`,
        dwellMs: r.dwell_ms,
        liked: r.liked,
        saved: r.saved,
        shared: r.shared,
        revisited: r.revisited,
      }));
      const scores = scoreJudgments(judgments);
      const scored = list.map((r) => ({
        arm: r.arm,
        score: scores.get(`${r.artifact_id}`) ?? 0,
      }));
      const windows: (number | null)[] = [];
      for (let i = 0; i < scored.length; i += WINDOW) {
        windows.push(evolvedWinRate(scored.slice(i, i + WINDOW)));
      }
      return {
        visitor,
        swipes: list.length,
        likes: list.filter((r) => r.liked).length,
        overall: evolvedWinRate(scored),
        windows,
        last: list[list.length - 1].created_at,
      };
    });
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
      <h1 style={{ fontSize: 22 }}>进化组胜率</h1>
      <p style={{ color: "#555", lineHeight: 1.5 }}>
        每行是一个浏览器。你刷到的图一半是从你自己留下的图繁殖出来的，一半是随机对照，外观一样。胜率
        = 随手抽一张进化图和一张对照图，进化图更受你喜欢的概率。0.50
        表示没用；每 {WINDOW} 张一段，越往后越高，就说明你的刷真的在生产。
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
              <th style={{ padding: 6 }}>点赞</th>
              <th style={{ padding: 6 }}>总胜率</th>
              <th style={{ padding: 6 }}>每 {WINDOW} 张一段</th>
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
                <td style={{ padding: 6, fontWeight: 700 }}>
                  {pct(s.overall)}
                </td>
                <td style={{ padding: 6 }}>{s.windows.map(pct).join(" → ")}</td>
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
