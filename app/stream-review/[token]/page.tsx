import { notFound } from "next/navigation";
import { type Case, isReviewer, loadCases } from "@/lib/stream/moderate";
import type { Reason } from "@/lib/stream/moderate/reasons";
import { Decide } from "./decide";

// 只给老板看：被举报的图，放回或删除。链接里的口令在库里（stream.review_token）。
export const dynamic = "force-dynamic";
export const metadata = {
  title: "举报审核",
  robots: { index: false },
  referrer: "no-referrer" as const,
};

const NAMES: Record<Reason, string> = {
  sexual: "色情或裸露",
  minor: "涉及未成年人",
  impersonation: "冒充真人",
  copyright: "侵权",
  other: "其他",
};
const when = (t: Date) =>
  t.toLocaleString("zh-CN", {
    timeZone: "America/Los_Angeles",
    month: "numeric",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

function Item({
  c,
  token,
  open,
}: {
  c: Case;
  token: string;
  /** 还等着他决定 */
  open: boolean;
}) {
  const minor =
    c.machine || c.reasons.some((r) => r.reason === "minor");
  const state =
    c.decision === "removed"
      ? "已删除"
      : c.hidden
        ? "已先撤下，别人看不到"
        : c.decision === "restored"
          ? "之前放回过，别人看得到"
          : "还在公共池里，别人看得到";
  return (
    <article className="mt-4 rounded-lg border p-3">
      <p className="font-medium">
        {[
          ...(c.machine ? ["机器看图发现：性感，而且有角色看着未成年"] : []),
          ...c.reasons.map((r) => `${NAMES[r.reason]} ${r.n} 人`),
        ].join("，")}
      </p>
      <p className="opacity-70">
        最近一次：{when(c.at)}。{state}。
        {c.kids > 0 ? `照着它做出来的 ${c.kids} 张会跟着一起处理。` : ""}
      </p>
      {minor ? (
        <p className="mt-1">
          如果确实是未成年人的性内容，按美国法律要报告
          NCMEC，请先交给法律团队。
          {c.reported
            ? `已在 ${when(c.reported)} 报告。`
            : "这张还没有报告。"}
          点“删除”以后，图和记录会锁起来留着，不会丢。
        </p>
      ) : null}
      <details className="my-2" open={!minor}>
        <summary className="cursor-pointer">看图</summary>
        {/* biome-ignore lint/performance/noImgElement: 要口令才能看的图，不走 next/image。 */}
        <img
          alt="被举报的图"
          className="mt-2 max-h-96 rounded"
          loading="lazy"
          src={`/api/stream/review?token=${encodeURIComponent(token)}&id=${c.id}`}
        />
      </details>
      <Decide
        final={c.machine}
        hidden={c.hidden}
        id={c.id}
        settled={open ? null : c.decision}
        token={token}
      />
    </article>
  );
}

export default async function ReviewPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  if (!(await isReviewer(token))) {
    notFound();
  }
  const { open, done } = await loadCases();
  return (
    <main className="mx-auto max-w-2xl px-4 py-8 text-sm leading-6">
      <h1 className="font-semibold text-xl">被举报、被机器拦下的图</h1>
      <p className="opacity-70">
        {open.length > 0
          ? `有 ${open.length} 张等你看。“放回”或“留着”，别人就能看到；“删除”就再也不出现。`
          : "现在没有等你看的。"}
      </p>
      {open.map((c) => (
        <Item c={c} key={c.id} open token={token} />
      ))}
      {done.length > 0 ? (
        <details className="mt-8">
          <summary className="cursor-pointer font-semibold text-base">
            已经处理过的（{done.length}）
          </summary>
          {done.map((c) => (
            <Item c={c} key={c.id} open={false} token={token} />
          ))}
        </details>
      ) : null}
    </main>
  );
}
