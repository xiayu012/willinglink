import { notFound } from "next/navigation";
import {
  type Case,
  isReviewer,
  loadCases,
  openTakedowns,
} from "@/lib/stream/moderate";
import type { Reason } from "@/lib/stream/moderate/reasons";
import { Close, Decide } from "./decide";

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
  intimate: "本人的私密图（真的或仿的）",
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
  const minor = c.reasons.some((r) => r.reason === "minor");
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
        {c.reasons.map((r) => `${NAMES[r.reason]} ${r.n} 人`).join("，")}
      </p>
      <p className="opacity-70">
        最近一次举报：{when(c.at)}。{state}。
        {c.kids > 0 ? `照着它做出来的 ${c.kids} 张会跟着一起处理。` : ""}
      </p>
      {minor ? (
        <p className="mt-1">
          如果确实是未成年人的性内容，按美国法律要报告
          NCMEC，请先交给法律团队。点“删除”以后，图和记录会锁起来留着，不会丢。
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
  const [{ open, done }, urgent] = await Promise.all([
    loadCases(),
    openTakedowns(),
  ]);
  const now = Date.now();
  return (
    <main className="mx-auto max-w-2xl px-4 py-8 text-sm leading-6">
      {urgent.map((t) => {
        const hours = Math.floor((t.due.getTime() - now) / 3_600_000);
        return (
          <article
            className="mb-4 rounded-lg border-2 border-red-600 p-3"
            key={t.code}
          >
            <p className="font-semibold text-red-600 text-base">
              {hours < 0
                ? `私密图申请已经超时 ${-hours} 小时，马上处理`
                : `私密图申请，还剩 ${hours} 小时`}
            </p>
            <p>
              {t.code}，{t.relation === "me" ? "本人" : "代理人"}：{t.name}，
              {t.email}
            </p>
            <p className="whitespace-pre-wrap break-words">{t.details}</p>
            <p className="opacity-70">
              {t.id
                ? "这张在下面的名单里，确认后点“删除”。"
                : "系统认不出是哪张。请找到那张图举报并删除，再点“处理完了”。"}
            </p>
            <Close code={t.code} token={token} />
          </article>
        );
      })}
      <h1 className="font-semibold text-xl">被举报的图</h1>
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
