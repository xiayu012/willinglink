"use client";

// 横图全屏看（老板 2026-12-22，照抖音的 Full screen）。信息流里图是铺满竖屏的，横图两边会被裁掉；
// 点 Full screen 就整张横着铺满。手机竖着拿：能锁横屏的（安卓）就锁，iPhone 锁不了，就把图转 90 度。
// 点一下任何地方退出。水印跟信息流里一样：他拥有的不盖。
import { useEffect, useState } from "react";
import styles from "./full-view.module.css";

/** 宽明显大于高才算横图 */
export const isWide = (img: HTMLImageElement) =>
  img.naturalWidth > img.naturalHeight * 1.15;

export function FullScreenButton({ onClick }: { onClick: () => void }) {
  return (
    <button
      className={styles.button}
      onClick={(event) => {
        event.stopPropagation();
        onClick();
      }}
      type="button"
    >
      <svg
        aria-hidden
        fill="none"
        height="18"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="1.8"
        viewBox="0 0 24 24"
        width="18"
      >
        <rect height="17" rx="2.2" width="10" x="3.5" y="3.5" />
        <path d="M17 5.5a5 5 0 0 1 3.5 4.8" />
        <path d="m20.8 8.2-.3 2.3-2.2-.6" />
        <path d="M17 14.5h3.5v6H17" opacity="0.55" />
      </svg>
      Full screen
    </button>
  );
}

export function FullView({
  src,
  clean,
  onClose,
}: {
  src: string;
  clean: boolean;
  onClose: () => void;
}) {
  // 屏幕竖着就转图；转成横屏（或者锁成横屏了）就不转
  const [tall, setTall] = useState(true);
  useEffect(() => {
    const look = () => setTall(window.innerHeight > window.innerWidth);
    look();
    window.addEventListener("resize", look);
    // 安卓：进全屏再锁横屏。不行（iPhone）就靠上面转图
    const page = document.documentElement;
    page
      .requestFullscreen?.()
      .then(() =>
        (
          screen.orientation as ScreenOrientation & {
            lock?: (o: string) => Promise<void>;
          }
        ).lock?.("landscape")
      )
      .catch(() => null);
    const key = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose();
      }
    };
    window.addEventListener("keydown", key);
    return () => {
      window.removeEventListener("resize", look);
      window.removeEventListener("keydown", key);
      if (document.fullscreenElement) {
        document.exitFullscreen?.().catch(() => null);
      }
      screen.orientation?.unlock?.();
    };
  }, [onClose]);
  return (
    <div
      aria-label="Full screen picture. Tap to close."
      aria-modal="true"
      className={styles.view}
      onClick={onClose}
      onKeyDown={() => undefined}
      role="dialog"
    >
      <div className={tall ? styles.turned : styles.flat}>
        {/* biome-ignore lint/performance/noImgElement: 跟信息流同一张图 */}
        <img alt="" className={styles.image} draggable={false} src={src} />
        {clean ? null : <div aria-hidden className={styles.sign} data-sign />}
      </div>
    </div>
  );
}
