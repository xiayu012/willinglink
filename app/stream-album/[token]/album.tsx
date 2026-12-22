"use client";

// 格子是一次次创作；点开后上下滑，看它一步步怎么改的，图下面是他当时说的话。
import { X } from "@/app/stream/icons";
import { useEffect, useState } from "react";
import type { Shot, Work } from "@/lib/stream/album";

const when = (at: string) =>
  new Date(at).toLocaleString("zh-CN", {
    timeZone: "America/Los_Angeles",
    month: "numeric",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

/** 没发布的那几次只说有几次，不给看。 */
function steps(shot: Shot, earlier: Shot | undefined) {
  if (shot.step === 0) {
    return shot.borrowed ? "照着信息流里的一张改的" : "最初这张";
  }
  const unseen = shot.step - (earlier ? earlier.step + 1 : 0);
  return unseen > 0
    ? `第 ${shot.step} 次改（前面有 ${unseen} 张没发布）`
    : `第 ${shot.step} 次改`;
}

export function Album({ works }: { works: Work[] }) {
  const [open, setOpen] = useState<Work | null>(null);

  // 手机的返回键是关掉这一组，不是离开相册。
  useEffect(() => {
    const back = () => setOpen(null);
    window.addEventListener("popstate", back);
    return () => window.removeEventListener("popstate", back);
  }, []);
  useEffect(() => {
    if (!open) {
      return;
    }
    const key = (e: KeyboardEvent) => e.key === "Escape" && history.back();
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", key);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", key);
    };
  }, [open]);

  return (
    <>
      <ul className="mx-auto grid max-w-5xl grid-cols-3 gap-0.5 sm:grid-cols-4 md:grid-cols-5">
        {works.map((work) => {
          const last = work.shots.at(-1);
          return last ? (
            <li key={work.root}>
              <button
                aria-label={last.words || "打开作品"}
                className="relative block aspect-[4/5] w-full bg-white/10"
                onClick={() => {
                  history.pushState(null, "");
                  setOpen(work);
                }}
                type="button"
              >
                {/* biome-ignore lint/performance/noImgElement: 图直接从文件托管拿，不绕我们的服务器 */}
                <img
                  alt=""
                  className="size-full object-cover"
                  decoding="async"
                  loading="lazy"
                  src={last.src}
                />
                {last.step > 0 ? (
                  <span className="absolute right-1 bottom-1 rounded bg-black/65 px-1.5 text-xs">
                    改 {last.step} 次
                  </span>
                ) : null}
              </button>
            </li>
          ) : null;
        })}
      </ul>
      {open ? (
        <div
          aria-label="作品"
          aria-modal="true"
          className="fixed inset-0 z-10 overflow-y-auto overscroll-contain bg-black"
          role="dialog"
        >
          <button
            aria-label="关掉"
            className="fixed top-3 right-3 z-10 rounded-full bg-black/60 p-2.5"
            onClick={() => history.back()}
            type="button"
          >
            <X className="size-6" />
          </button>
          <div className="mx-auto max-w-xl pb-16">
            {open.shots.map((shot, i) => (
              <figure className="pb-8" key={shot.id}>
                {/* biome-ignore lint/performance/noImgElement: 同上 */}
                <img
                  alt=""
                  className="w-full"
                  decoding="async"
                  loading={i < 2 ? "eager" : "lazy"}
                  src={shot.src}
                />
                <figcaption className="px-4 pt-3">
                  <p className="whitespace-pre-wrap break-words text-lg leading-snug">
                    {shot.words}
                  </p>
                  <p className="mt-1 text-sm text-white/60">
                    {steps(shot, open.shots[i - 1])}，{when(shot.at)} 发布
                  </p>
                </figcaption>
              </figure>
            ))}
          </div>
        </div>
      ) : null}
    </>
  );
}
