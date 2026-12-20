import type { Viewport } from "next";
import { notFound } from "next/navigation";
import { loadAlbum, loadToday } from "@/lib/stream/album";
import { isReviewer, openTakedowns } from "@/lib/stream/moderate";
import { Album } from "./album";

// 只给老板看：用户发布了的作品，像手机相册一样往下刷。口令和审核页是同一个（stream.review_token）。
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
  const [{ works, next }, today, urgent] = await Promise.all([
    loadAlbum(from),
    from ? null : loadToday(),
    openTakedowns(),
  ]);
  return (
    <main className="min-h-dvh bg-black pb-10 text-white">
      {urgent[0] ? (
        <a
          className="block bg-red-700 px-4 py-3 text-center font-semibold"
          href={`/stream-review/${token}`}
        >
          有 {urgent.length} 份私密图删除申请等你处理，最急的要在{" "}
          {urgent[0].due.toLocaleString("zh-CN", {
            timeZone: "America/Los_Angeles",
            month: "numeric",
            day: "numeric",
            hour: "2-digit",
            minute: "2-digit",
          })}{" "}
          前删掉。点这里看。
        </a>
      ) : null}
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
