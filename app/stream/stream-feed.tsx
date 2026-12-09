"use client";

import {
  Bookmark,
  ChevronDown,
  ChevronUp,
  Compass,
  Heart,
  House,
  MessageCircle,
  MessageSquare,
  Plus,
  Radio,
  Search,
  Share2,
  User,
  Users,
} from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import type { StreamItem } from "@/lib/stream/items";
import styles from "./stream.module.css";

// 竖屏图片信息流：手机上整屏一张、上下滑切换；电脑上中间一列，按钮在右侧。
// 点赞 / 收藏暂存在浏览器本地（localStorage），以后接用户行为记录时再入库。
//
// 翻页必须跟得上手（老板 2026-12-09 长期原则：手指再快也要即时响应）。所以不用浏览器的
// scroll-snap（它每次都要等吸附动画走完才认下一次滑动），而是自己处理手势：
// - 拖动时直接改 transform 跟手，不经过 React 渲染；
// - 松手后的归位动画很短，而且随时可被下一次触摸打断，从当前画面位置接着拖；
// - 快速连划时，每一下都从「目标页」而不是「画面停在哪」往后加一页，一下都不丢；
// - 只渲染当前页附近几张，内容再多也不卡。

const LIKES_KEY = "wl-stream-likes";
const SAVES_KEY = "wl-stream-saves";

function readSet(key: string): Set<string> {
  try {
    const raw = window.localStorage.getItem(key);
    return new Set(raw ? (JSON.parse(raw) as string[]) : []);
  } catch {
    return new Set();
  }
}

function writeSet(key: string, value: Set<string>) {
  try {
    window.localStorage.setItem(key, JSON.stringify([...value]));
  } catch {
    // 隐私模式等写不进去时，只在本次会话内生效。
  }
}

function comingSoon(label: string) {
  toast(`${label} is coming soon`);
}

const TOP_TABS = ["Explore", "Following", "For You"] as const;

/** 松手后归位动画时长。短，而且可被打断。 */
const SETTLE_MS = 160;
/** 超过这个速度（px/ms）就算「甩」，不管拖了多远都翻页。 */
const FLING_VELOCITY = 0.25;
/** 慢慢拖超过一屏的这个比例，松手也翻页。 */
const DRAG_RATIO = 0.15;
/** 手指移动超过这个像素才算拖动，否则当作点击。 */
const TAP_SLOP = 6;
/** 当前页前后各渲染几张。 */
const WINDOW_BEHIND = 2;
const WINDOW_AHEAD = 3;

type Drag = {
  pointerId: number;
  startY: number;
  base: number;
  lastY: number;
  lastT: number;
  velocity: number;
  moved: boolean;
};

export function StreamFeed({ items }: { items: StreamItem[] }) {
  const viewportRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const indexRef = useRef(0);
  const heightRef = useRef(0);
  const dragRef = useRef<Drag | null>(null);
  const lastTapRef = useRef(0);
  const wheelRef = useRef({
    acc: 0,
    locked: false,
    lastAbs: 0,
    lastStep: 0,
    timer: 0,
  });
  const [index, setIndex] = useState(0);
  const [likes, setLikes] = useState<Set<string>>(new Set());
  const [saves, setSaves] = useState<Set<string>>(new Set());
  const [burstId, setBurstId] = useState<string | null>(null);

  // 占位阶段内容有限，循环播放，刷不到底。
  const itemAt = useCallback(
    (i: number) => items[((i % items.length) + items.length) % items.length],
    [items]
  );

  useEffect(() => {
    setLikes(readSet(LIKES_KEY));
    setSaves(readSet(SAVES_KEY));
  }, []);

  const setOffset = useCallback((px: number, animate: boolean) => {
    const track = trackRef.current;
    if (!track) {
      return;
    }
    track.style.transition = animate
      ? `transform ${SETTLE_MS}ms cubic-bezier(0.22, 0.9, 0.3, 1)`
      : "none";
    track.style.transform = `translate3d(0, ${px}px, 0)`;
  }, []);

  /** 画面此刻实际停在哪（动画中途也准），用于打断动画接着拖。 */
  const visualOffset = useCallback(() => {
    const track = trackRef.current;
    if (!track) {
      return 0;
    }
    const transform = getComputedStyle(track).transform;
    return transform && transform !== "none" ? new DOMMatrix(transform).m42 : 0;
  }, []);

  const goTo = useCallback(
    (target: number) => {
      const next = Math.max(0, target);
      indexRef.current = next;
      setIndex(next);
      setOffset(-next * heightRef.current, true);
    },
    [setOffset]
  );

  // 记录视口高度；转屏、改窗口大小时立即对齐到当前页。
  useEffect(() => {
    const viewport = viewportRef.current;
    if (!viewport) {
      return;
    }
    const measure = () => {
      heightRef.current = viewport.clientHeight;
      setOffset(-indexRef.current * heightRef.current, false);
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(viewport);
    return () => observer.disconnect();
  }, [setOffset]);

  // 预加载后面几张真实图片，翻过去时已经在缓存里。
  useEffect(() => {
    for (let i = index + 1; i <= index + WINDOW_AHEAD; i++) {
      const url = itemAt(i).imageUrl;
      if (url) {
        const image = new Image();
        image.decoding = "async";
        image.src = url;
      }
    }
  }, [index, itemAt]);

  const onPointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    if (event.pointerType === "mouse" && event.button !== 0) {
      return;
    }
    // 动画中途按下：冻结在当前画面位置，从这里接着拖。
    const base = visualOffset();
    setOffset(base, false);
    dragRef.current = {
      pointerId: event.pointerId,
      startY: event.clientY,
      base,
      lastY: event.clientY,
      lastT: event.timeStamp,
      velocity: 0,
      moved: false,
    };
  };

  const onPointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) {
      return;
    }
    const dy = event.clientY - drag.startY;
    if (!drag.moved) {
      if (Math.abs(dy) < TAP_SLOP) {
        return;
      }
      drag.moved = true;
      viewportRef.current?.setPointerCapture(event.pointerId);
    }
    const dt = event.timeStamp - drag.lastT;
    if (dt > 0) {
      drag.velocity = (event.clientY - drag.lastY) / dt;
    }
    drag.lastY = event.clientY;
    drag.lastT = event.timeStamp;
    let offset = drag.base + dy;
    // 第一张往下拉时加阻尼，提示已经到顶。
    if (offset > 0) {
      offset /= 3;
    }
    setOffset(offset, false);
  };

  const onPointerEnd = (event: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) {
      return;
    }
    dragRef.current = null;
    const height = heightRef.current || 1;
    if (!drag.moved) {
      // 只是点了一下：如果刚才打断了动画，就让它把剩下的走完。
      setOffset(-indexRef.current * height, true);
      // 自己判断双击点赞：触摸屏上禁用了浏览器手势后，原生 dblclick 不可靠。
      const onButton = (event.target as HTMLElement).closest("button");
      const now = event.timeStamp;
      if (!onButton && now - lastTapRef.current < 300) {
        lastTapRef.current = 0;
        onDoubleTap(itemAt(indexRef.current).id);
      } else {
        lastTapRef.current = onButton ? 0 : now;
      }
      return;
    }
    const dy = event.clientY - drag.startY;
    // 手指停住一会儿再松开，不算甩。
    const velocity = event.timeStamp - drag.lastT > 80 ? 0 : drag.velocity;
    const current = indexRef.current;
    let target: number;
    if (velocity < -FLING_VELOCITY) {
      target = current + 1;
    } else if (velocity > FLING_VELOCITY) {
      target = current - 1;
    } else {
      const position = -(drag.base + dy) / height;
      if (dy < -height * DRAG_RATIO) {
        target = Math.max(current, Math.ceil(position));
      } else if (dy > height * DRAG_RATIO) {
        target = Math.min(current, Math.floor(position));
      } else {
        target = current;
      }
    }
    goTo(target);
  };

  // 滚轮：鼠标滚轮每一格翻一页，不设冷却；触控板一次滑动只翻一页（它会带一长串惯性事件）。
  const onWheel = (event: React.WheelEvent<HTMLDivElement>) => {
    const wheel = wheelRef.current;
    const delta = event.deltaMode === 1 ? event.deltaY * 40 : event.deltaY;
    const abs = Math.abs(delta);
    window.clearTimeout(wheel.timer);
    wheel.timer = window.setTimeout(() => {
      wheel.locked = false;
      wheel.acc = 0;
      wheel.lastAbs = 0;
    }, 120);

    const isMouseNotch = abs >= 100 && Number.isInteger(delta);
    if (isMouseNotch) {
      wheel.locked = false;
      wheel.acc = 0;
      goTo(indexRef.current + Math.sign(delta));
      return;
    }
    // 触控板：力度重新变大说明是新的一次滑动，解锁。
    if (wheel.locked && abs > wheel.lastAbs * 1.6 && abs > 8) {
      wheel.locked = false;
      wheel.acc = 0;
    }
    wheel.lastAbs = abs;
    if (wheel.locked) {
      return;
    }
    wheel.acc += delta;
    if (Math.abs(wheel.acc) >= 30) {
      goTo(indexRef.current + Math.sign(wheel.acc));
      wheel.acc = 0;
      wheel.locked = true;
    }
  };

  // 电脑端键盘上下键切换，每按一下立即翻。
  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.key === "ArrowDown" || event.key === "j") {
        event.preventDefault();
        goTo(indexRef.current + 1);
      } else if (event.key === "ArrowUp" || event.key === "k") {
        event.preventDefault();
        goTo(indexRef.current - 1);
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [goTo]);

  const windowStart = Math.max(0, index - WINDOW_BEHIND);
  const windowIndices = Array.from(
    { length: index + WINDOW_AHEAD - windowStart + 1 },
    (_, k) => windowStart + k
  );

  const toggle = (
    key: string,
    id: string,
    setState: React.Dispatch<React.SetStateAction<Set<string>>>,
    force?: boolean
  ) => {
    setState((previous) => {
      const next = new Set(previous);
      const shouldAdd = force ?? !next.has(id);
      if (shouldAdd) {
        next.add(id);
      } else {
        next.delete(id);
      }
      writeSet(key, next);
      return next;
    });
  };

  const like = (id: string, force?: boolean) =>
    toggle(LIKES_KEY, id, setLikes, force);
  const save = (id: string) => toggle(SAVES_KEY, id, setSaves);

  function onDoubleTap(id: string) {
    like(id, true);
    setBurstId(id);
    window.setTimeout(() => setBurstId(null), 700);
  }

  const share = async (item: StreamItem) => {
    // 单张图的永久链接等内容入库后再做，现在先分享首页。
    const url = `${window.location.origin}/`;
    try {
      if (navigator.share) {
        await navigator.share({
          title: "WillingLink",
          text: item.caption,
          url,
        });
        return;
      }
      await navigator.clipboard.writeText(url);
      toast("Link copied");
    } catch {
      // 用户取消分享时不提示。
    }
  };

  return (
    <div className={styles.shell}>
      <aside className={styles.sidebar} aria-label="Main navigation">
        <a className={styles.brand} href="/">
          WillingLink
        </a>
        <nav className={styles.sideNav}>
          <button className={styles.sideActive} type="button">
            <House aria-hidden size={22} /> For You
          </button>
          <button onClick={() => comingSoon("Explore")} type="button">
            <Compass aria-hidden size={22} /> Explore
          </button>
          <button onClick={() => comingSoon("Following")} type="button">
            <Users aria-hidden size={22} /> Following
          </button>
          <button onClick={() => comingSoon("Live")} type="button">
            <Radio aria-hidden size={22} /> Live
          </button>
          <button onClick={() => comingSoon("Profile")} type="button">
            <User aria-hidden size={22} /> Profile
          </button>
        </nav>
      </aside>

      <header className={styles.topBar}>
        <button
          aria-label="Live"
          className={styles.topIcon}
          onClick={() => comingSoon("Live")}
          type="button"
        >
          <Radio aria-hidden size={24} />
        </button>
        <nav aria-label="Feeds" className={styles.tabs}>
          {TOP_TABS.map((tab) =>
            tab === "For You" ? (
              <span aria-current="page" className={styles.tabActive} key={tab}>
                {tab}
              </span>
            ) : (
              <button
                className={styles.tab}
                key={tab}
                onClick={() => comingSoon(tab)}
                type="button"
              >
                {tab}
              </button>
            )
          )}
        </nav>
        <button
          aria-label="Search"
          className={styles.topIcon}
          onClick={() => comingSoon("Search")}
          type="button"
        >
          <Search aria-hidden size={24} />
        </button>
      </header>

      <main
        className={styles.feed}
        onPointerCancel={onPointerEnd}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerEnd}
        onWheel={onWheel}
        ref={viewportRef}
      >
        <div className={styles.track} ref={trackRef}>
          {windowIndices.map((position) => {
            const item = itemAt(position);
            const liked = likes.has(item.id);
            const saved = saves.has(item.id);
            return (
              <section
                aria-hidden={position !== index}
                aria-label={item.caption}
                className={styles.slide}
                key={position}
                style={{ transform: `translate3d(0, ${position * 100}%, 0)` }}
              >
                <div className={styles.stage}>
                  <div
                    className={styles.media}
                    style={
                      item.imageUrl
                        ? undefined
                        : {
                            background: `linear-gradient(160deg, ${item.placeholder[0]}, ${item.placeholder[1]})`,
                          }
                    }
                  >
                    {item.imageUrl ? (
                      // biome-ignore lint/performance/noImgElement: 生成图来自外部存储，尺寸固定 9:16，不走 next/image 优化。
                      <img
                        alt={item.alt}
                        className={styles.image}
                        decoding="async"
                        draggable={false}
                        loading="eager"
                        src={item.imageUrl}
                      />
                    ) : (
                      <span className={styles.placeholderLabel}>
                        AI image placeholder
                      </span>
                    )}
                    {burstId === item.id && (
                      <Heart
                        aria-hidden
                        className={styles.burst}
                        fill="currentColor"
                      />
                    )}
                    <div className={styles.info}>
                      <p className={styles.author}>WillingLink AI</p>
                      <p className={styles.caption}>
                        {item.caption}{" "}
                        {item.tags.map((tag) => (
                          <span className={styles.tag} key={tag}>
                            #{tag}{" "}
                          </span>
                        ))}
                      </p>
                    </div>
                  </div>

                  <div className={styles.actions}>
                    <div className={styles.avatar} aria-hidden>
                      W
                    </div>
                    <button
                      aria-label={liked ? "Unlike" : "Like"}
                      aria-pressed={liked}
                      className={styles.action}
                      onClick={() => like(item.id)}
                      type="button"
                    >
                      <span className={styles.actionIcon}>
                        <Heart
                          aria-hidden
                          className={liked ? styles.liked : undefined}
                          fill="currentColor"
                          size={30}
                        />
                      </span>
                      <span className={styles.count}>{liked ? 1 : 0}</span>
                    </button>
                    <button
                      aria-label="Comments"
                      className={styles.action}
                      onClick={() => comingSoon("Comments")}
                      type="button"
                    >
                      <span className={styles.actionIcon}>
                        <MessageCircle
                          aria-hidden
                          fill="currentColor"
                          size={30}
                        />
                      </span>
                      <span className={styles.count}>0</span>
                    </button>
                    <button
                      aria-label={saved ? "Remove from saved" : "Save"}
                      aria-pressed={saved}
                      className={styles.action}
                      onClick={() => save(item.id)}
                      type="button"
                    >
                      <span className={styles.actionIcon}>
                        <Bookmark
                          aria-hidden
                          className={saved ? styles.saved : undefined}
                          fill="currentColor"
                          size={28}
                        />
                      </span>
                      <span className={styles.count}>{saved ? 1 : 0}</span>
                    </button>
                    <button
                      aria-label="Share"
                      className={styles.action}
                      onClick={() => share(item)}
                      type="button"
                    >
                      <span className={styles.actionIcon}>
                        <Share2 aria-hidden size={28} />
                      </span>
                      <span className={styles.count}>Share</span>
                    </button>
                  </div>
                </div>
              </section>
            );
          })}
        </div>
      </main>

      <div className={styles.stepper}>
        <button
          aria-label="Previous"
          disabled={index === 0}
          onClick={() => goTo(indexRef.current - 1)}
          type="button"
        >
          <ChevronUp aria-hidden size={24} />
        </button>
        <button
          aria-label="Next"
          onClick={() => goTo(indexRef.current + 1)}
          type="button"
        >
          <ChevronDown aria-hidden size={24} />
        </button>
      </div>

      <nav aria-label="App" className={styles.bottomNav}>
        <button className={styles.bottomActive} type="button">
          <House aria-hidden size={24} />
          <span>Home</span>
        </button>
        <button onClick={() => comingSoon("Explore")} type="button">
          <Compass aria-hidden size={24} />
          <span>Explore</span>
        </button>
        <button
          aria-label="Create"
          className={styles.create}
          onClick={() => comingSoon("Create")}
          type="button"
        >
          <Plus aria-hidden size={22} strokeWidth={3} />
        </button>
        <button onClick={() => comingSoon("Inbox")} type="button">
          <MessageSquare aria-hidden size={24} />
          <span>Inbox</span>
        </button>
        <button onClick={() => comingSoon("Profile")} type="button">
          <User aria-hidden size={24} />
          <span>Profile</span>
        </button>
      </nav>
    </div>
  );
}
