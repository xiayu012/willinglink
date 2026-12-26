import type { Viewport } from "next";
import { notFound } from "next/navigation";
import { loadAlbum, loadTakenDown, loadToday } from "@/lib/stream/album";
import { isReviewer } from "@/lib/stream/moderate";
import { Decide } from "../../stream-review/[token]/decide";
import { Album } from "./album";

// 只给老板看：用户发布了的作品，像手机相册一样往下刷；撤下来的收在最上面一行里，他想起来才点开。口令和审核页是同一个（stream.review_token）。
export const dynamic = "force-dynamic";
export const metadata = {
  title: "作品相册",
  robots: { index: false },
  referrer: "no-referrer" as const,
};
export const viewport: Viewport = { themeColor: "#000000" };

export default async function AlbumPage({
  params,
  searchParams,
}: {
  params: Promise<{ token: string }>;
  searchParams: Promise<{ before?: string }>;
}) {
  const { token } = await params;
  if (!(await isReviewer(token))) {
    notFound();
  }
  const { before } = await searchParams;
  const since = before ? new Date(before) : null;
  const from = since && !Number.isNaN(since.getTime()) ? since : null;
  const [{ works, next }, today, down] = await Promise.all([
    loadAlbum(from),
    from ? null : loadToday(),
    from ? [] : loadTakenDown(),
  ]);
  return (
    <main className="min-h-dvh bg-black pb-10 text-white">
      {today ? (
        <dl className="mx-auto grid max-w-3xl grid-cols-5 gap-1 px-2 py-4 text-center">
          {[
            ["今天人数", today.people],
            ["画成", today.pictures],
            ["改图", today.edits],
            ["发布", today.published],
            ["约花", `$${today.usd.toFixed(2)}`],
          ].map(([name, value]) => (
            <div className="flex flex-col-reverse" key={name}>
              <dt className="text-white/60 text-xs">{name}</dt>
              <dd className="font-semibold text-xl tabular-nums">{value}</dd>
            </div>
          ))}
        </dl>
      ) : null}
      {down.length > 0 ? (
        <details className="mx-auto max-w-xl pb-4">
          <summary className="cursor-pointer px-4 py-3 text-white/60">
            已下架，等你看（{down.length}）
          </summary>
          {down.map((c) => (
            <figure className="pb-8" key={c.id}>
              {/* biome-ignore lint/performance/noImgElement: 要口令才能看的图，不走 next/image */}
              <img
                alt=""
                className="w-full"
                loading="lazy"
                src={`/api/stream/review?token=${encodeURIComponent(token)}&id=${c.id}`}
              />
              <figcaption className="px-4 pt-3">
                <p className="whitespace-pre-wrap break-words text-lg leading-snug">
                  {c.said || "（自动画的，没有人说话）"}
                </p>
                <p className="mt-1 whitespace-pre-wrap break-words text-sm text-white/60">
                  {c.prompt}
                </p>
                <p className="mt-1 mb-3 text-sm text-white/60">
                  {c.machine ? "机器看出疑点" : "用户举报"}
                </p>
                <Decide
                  final={c.machine}
                  hidden
                  id={c.id}
                  settled={null}
                  token={token}
                />
              </figcaption>
            </figure>
          ))}
        </details>
      ) : null}
      {works.length > 0 ? (
        <Album works={works} />
      ) : (
        <p className="px-4 py-20 text-center text-white/60">
          还没有人发布作品。有人点了发布，就会出现在这里。
        </p>
      )}
      {next ? (
        <a
          className="mx-auto mt-6 block w-fit rounded-full bg-white/15 px-6 py-3"
          href={`?before=${encodeURIComponent(next)}`}
        >
          看更早的
        </a>
      ) : null}
    </main>
  );
}
