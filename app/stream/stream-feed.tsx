"use client";

import {
  Bookmark,
  ChevronDown,
  ChevronUp,
  Compass,
  Download,
  Heart,
  House,
  MessageSquare,
  Plus,
  Radio,
  Search,
  Share2,
  User,
  Users,
} from "lucide-react";
import { memo, useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { type FeedItem, localBatch, toFeedItem } from "@/lib/stream/feed-item";
import styles from "./stream.module.css";

// 竖屏图片信息流：手机上整屏一张、上下滑切换；电脑上中间一列，按钮在右侧。
// 点赞 / 收藏在浏览器本地记着（显示用），同时作为判断交给服务器。
//
// 刷就是生产（2026-12-14）：每离开一张，就把这一张的判断（停留毫秒、划速、点赞、收藏、
// 分享、是否翻回来看）交给 /api/stream/next，服务器从你自己留下的作品里繁殖下一批。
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

/** 双指放大的上限。 */
const PINCH_MAX_SCALE = 4;
/** 松开手指后图片弹回原样的时长。 */
const PINCH_RELEASE_MS = 200;

// 双指放大（老板 2026-12-14）：像 Instagram 一样，两根手指按住就放大、跟着手指挪，
// 松开就弹回。放大期间不翻页；直接改当前这张图的 transform，不经过 React 渲染。
type Pinch = {
  image: HTMLElement;
  startDistance: number;
  startMidX: number;
  startMidY: number;
};

type Drag = {
  pointerId: number;
  startY: number;
  base: number;
  lastY: number;
  lastT: number;
  velocity: number;
  moved: boolean;
};

type SlideProps = {
  item: FeedItem;
  position: number;
  active: boolean;
  liked: boolean;
  saved: boolean;
  burst: boolean;
  onLike: (id: string) => void;
  onSave: (id: string) => void;
  onShare: (item: FeedItem) => void;
  onDownload: (item: FeedItem) => void;
};

// 单张卡片。用 memo 包起来：翻页时只有新进入窗口的那张会渲染，其余几张不动，
// 避免翻页那一帧做多余的工作而掉帧。
const Slide = memo(function Slide({
  item,
  position,
  active,
  liked,
  saved,
  burst,
  onLike,
  onSave,
  onShare,
  onDownload,
}: SlideProps) {
  return (
    <section
      aria-hidden={!active}
      aria-label="AI-generated image"
      className={styles.slide}
      style={{ transform: `translate3d(0, ${position * 100}%, 0)` }}
    >
      <div className={styles.stage}>
        <div className={styles.media}>
          {/* biome-ignore lint/performance/noImgElement: 程序画的 SVG 和按需出的真图，都不走 next/image。 */}
          <img
            alt=""
            className={styles.image}
            decoding="async"
            draggable={false}
            src={item.src}
          />
          {burst && (
            <Heart aria-hidden className={styles.burst} fill="currentColor" />
          )}
          <div className={styles.info}>
            <p className={styles.author}>WillingLink</p>
          </div>
        </div>

        <div className={styles.actions}>
          <div aria-hidden className={styles.avatar}>
            W
          </div>
          <button
            aria-label={liked ? "Unlike" : "Like"}
            aria-pressed={liked}
            className={styles.action}
            onClick={() => onLike(item.id)}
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
            aria-label="Download"
            className={styles.action}
            onClick={() => onDownload(item)}
            type="button"
          >
            <span className={styles.actionIcon}>
              <Download aria-hidden size={28} />
            </span>
            <span className={styles.count}>Save</span>
          </button>
          <button
            aria-label={saved ? "Remove from saved" : "Save"}
            aria-pressed={saved}
            className={styles.action}
            onClick={() => onSave(item.id)}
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
            onClick={() => onShare(item)}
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
});

const VISITOR_KEY = "wl-stream-visitor";
/** 离末尾还剩这么多张时就去领下一批，刷得再快也不断粮。 */
// 真图第一次出要 5–6 秒，提前多要一批，手再快也刷不到还没出好的图。
const PREFETCH_AHEAD = 14;
const BATCH = 10;

function visitorId(): string {
  try {
    const saved = window.localStorage.getItem(VISITOR_KEY);
    if (saved && /^[a-z0-9-]{8,40}$/.test(saved)) {
      return saved;
    }
    const fresh = crypto.randomUUID();
    window.localStorage.setItem(VISITOR_KEY, fresh);
    return fresh;
  } catch {
    return crypto.randomUUID();
  }
}

type PendingJudgment = {
  artifactId: string;
  dwellMs: number;
  velocity: number;
  liked: boolean;
  saved: boolean;
  shared: boolean;
  revisited: boolean;
  captured: boolean;
};

export function StreamFeed() {
  const viewportRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const indexRef = useRef(0);
  const heightRef = useRef(0);
  const dragRef = useRef<Drag | null>(null);
  const pointersRef = useRef(new Map<number, { x: number; y: number }>());
  const pinchRef = useRef<Pinch | null>(null);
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

  const [items, setItems] = useState<FeedItem[]>([]);
  const itemsRef = useRef<FeedItem[]>([]);
  const visitorRef = useRef("");
  const pendingRef = useRef<PendingJudgment[]>([]);
  const fetchingRef = useRef(false);
  const enteredAtRef = useRef(0);
  const maxSeenRef = useRef(0);
  const lastVelocityRef = useRef(0);
  const sharedRef = useRef<Set<string>>(new Set());
  const likesRef = useRef<Set<string>>(new Set());
  const savesRef = useRef<Set<string>>(new Set());
  const capturedRef = useRef<Set<string>>(new Set());

  const itemAt = useCallback((i: number) => items[i], [items]);
  /** 还在出图 / 下载中的张数：没好的图不进队列，刷到的永远是已经能看的图。 */
  const loadingRef = useRef(0);

  /**
   * 一张真图先在后台加载好，再排进队尾。服务器出图第一次可能超时（GPU 冷启动），
   * 失败就隔几秒再要一次，最多 6 次；实在不行就放弃这一张，不留黑屏。
   */
  const admit = useCallback((item: FeedItem) => {
    loadingRef.current += 1;
    const tryLoad = (attempt: number) => {
      const image = new Image();
      image.decoding = "async";
      image.onload = () => {
        loadingRef.current -= 1;
        itemsRef.current = [...itemsRef.current, item];
        if (itemsRef.current.length === 1) {
          // 第一张出现时才开始算停留时间。
          enteredAtRef.current = performance.now();
        }
        setItems(itemsRef.current);
      };
      image.onerror = () => {
        if (attempt >= 6) {
          loadingRef.current -= 1;
          return;
        }
        setTimeout(() => tryLoad(attempt + 1), 2000 * (attempt + 1));
      };
      image.src = attempt === 0 ? item.src : `${item.src}?retry=${attempt}`;
    };
    tryLoad(0);
  }, []);

  /** 交出攒着的判断，领下一批。 */
  const fetchMore = useCallback(async () => {
    // 上一批还有一半没出好就先不要新的，免得 GPU 前面排一长队。
    if (fetchingRef.current || loadingRef.current >= BATCH / 2) {
      return;
    }
    fetchingRef.current = true;
    const judgments = pendingRef.current;
    pendingRef.current = [];
    try {
      const response = await fetch("/api/stream/next", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          visitor: visitorRef.current,
          judgments,
          want: BATCH,
        }),
      });
      if (!response.ok) {
        throw new Error(String(response.status));
      }
      const data = (await response.json()) as { items?: unknown[] };
      const fresh = (data.items ?? [])
        .map(toFeedItem)
        .filter((i): i is FeedItem => i !== null);
      if (fresh.length === 0) {
        throw new Error("empty");
      }
      // 程序画的图马上能看，直接排队；真图加载好了才排进去（admit）。
      const instant = fresh.filter((item) => item.src.startsWith("data:"));
      itemsRef.current = [...itemsRef.current, ...instant];
      for (const item of fresh) {
        if (!item.src.startsWith("data:")) {
          admit(item);
        }
      }
    } catch {
      // 服务器暂时不可用：判断放回去下次再交，先本地画几张保证能刷。
      pendingRef.current = [...judgments, ...pendingRef.current];
      itemsRef.current = [...itemsRef.current, ...localBatch(BATCH)];
    } finally {
      fetchingRef.current = false;
      setItems(itemsRef.current);
    }
  }, [admit]);

  /** 离开一张时，记下这一张的判断。 */
  const finalizeJudgment = useCallback((position: number) => {
    const item = itemsRef.current[position];
    if (!item || item.local || enteredAtRef.current === 0) {
      return;
    }
    pendingRef.current.push({
      artifactId: item.id,
      dwellMs: Math.round(performance.now() - enteredAtRef.current),
      velocity: Math.round(lastVelocityRef.current * 1000) / 1000,
      liked: likesRef.current.has(item.id),
      saved: savesRef.current.has(item.id),
      shared: sharedRef.current.has(item.id),
      revisited: position < maxSeenRef.current,
      captured: capturedRef.current.has(item.id),
    });
    lastVelocityRef.current = 0;
  }, []);

  useEffect(() => {
    visitorRef.current = visitorId();
    enteredAtRef.current = performance.now();
    fetchMore().then(() => {
      enteredAtRef.current = performance.now();
    });
    // 关页面 / 切走时，用 sendBeacon 把最后攒的判断交掉（不生产）。
    const flush = () => {
      if (document.visibilityState !== "hidden") {
        return;
      }
      finalizeJudgment(indexRef.current);
      enteredAtRef.current = 0;
      const judgments = pendingRef.current;
      if (judgments.length === 0) {
        return;
      }
      pendingRef.current = [];
      navigator.sendBeacon(
        "/api/stream/next",
        new Blob(
          [JSON.stringify({ visitor: visitorRef.current, judgments, want: 0 })],
          { type: "application/json" }
        )
      );
    };
    const resume = () => {
      if (document.visibilityState === "visible") {
        enteredAtRef.current = performance.now();
      }
    };
    document.addEventListener("visibilitychange", flush);
    document.addEventListener("visibilitychange", resume);
    return () => {
      document.removeEventListener("visibilitychange", flush);
      document.removeEventListener("visibilitychange", resume);
    };
  }, [fetchMore, finalizeJudgment]);

  useEffect(() => {
    setLikes(readSet(LIKES_KEY));
    setSaves(readSet(SAVES_KEY));
  }, []);

  // 判断在离开时读取，用 ref 同步最新的点赞 / 收藏状态。
  useEffect(() => {
    likesRef.current = likes;
  }, [likes]);
  useEffect(() => {
    savesRef.current = saves;
  }, [saves]);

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
      const last = Math.max(0, itemsRef.current.length - 1);
      const next = Math.max(0, Math.min(last, target));
      const previous = indexRef.current;
      if (next !== previous) {
        finalizeJudgment(previous);
        maxSeenRef.current = Math.max(maxSeenRef.current, previous, next);
        enteredAtRef.current = performance.now();
      }
      indexRef.current = next;
      setIndex(next);
      setOffset(-next * heightRef.current, true);
      if (itemsRef.current.length - next <= PREFETCH_AHEAD) {
        fetchMore();
      }
    },
    [setOffset, finalizeJudgment, fetchMore]
  );

  // 截图 / 想存图也是判断：桌面截图快捷键，或在图上长按 / 右键（弹出存图菜单）。
  // 手机系统截图网页看不到，这里只记得到的。不拦截任何默认行为。
  useEffect(() => {
    const mark = () => {
      const item = itemsRef.current[indexRef.current];
      if (item && !item.local) {
        capturedRef.current.add(item.id);
      }
    };
    const onKey = (event: KeyboardEvent) => {
      const macShot =
        event.metaKey && event.shiftKey && ["3", "4", "5"].includes(event.key);
      const winShot =
        event.metaKey && event.shiftKey && event.key.toLowerCase() === "s";
      if (event.key === "PrintScreen" || macShot || winShot) {
        mark();
      }
    };
    const onMenu = (event: MouseEvent) => {
      if (event.target instanceof HTMLImageElement) {
        mark();
      }
    };
    // PrintScreen 在 Windows 上常常只有 keyup。
    window.addEventListener("keydown", onKey);
    window.addEventListener("keyup", onKey);
    window.addEventListener("contextmenu", onMenu);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("keyup", onKey);
      window.removeEventListener("contextmenu", onMenu);
    };
  }, []);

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
      const url = itemAt(i)?.src;
      if (url) {
        const image = new Image();
        image.decoding = "async";
        image.src = url;
        // 提前解码，翻过去时不用在那一帧现解大图。
        image.decode().catch(() => {});
      }
    }
  }, [index, itemAt]);

  /** 两根手指的距离和中点。 */
  const twoFingers = () => {
    const [a, b] = [...pointersRef.current.values()];
    return {
      distance: Math.hypot(b.x - a.x, b.y - a.y),
      midX: (a.x + b.x) / 2,
      midY: (a.y + b.y) / 2,
    };
  };

  const startPinch = () => {
    // 第二根手指落下：放弃这次翻页拖动，画面回到当前这张。
    dragRef.current = null;
    lastTapRef.current = 0;
    setOffset(-indexRef.current * heightRef.current, true);
    const image = viewportRef.current?.querySelector<HTMLElement>(
      'section[aria-hidden="false"] img'
    );
    if (!image) {
      return;
    }
    const { distance, midX, midY } = twoFingers();
    const rect = image.getBoundingClientRect();
    image.style.transition = "none";
    image.style.transformOrigin = `${midX - rect.left}px ${midY - rect.top}px`;
    image.style.willChange = "transform";
    image.style.zIndex = "2";
    pinchRef.current = {
      image,
      startDistance: Math.max(distance, 1),
      startMidX: midX,
      startMidY: midY,
    };
  };

  const movePinch = () => {
    const pinch = pinchRef.current;
    if (!pinch) {
      return;
    }
    const { distance, midX, midY } = twoFingers();
    const scale = Math.min(
      PINCH_MAX_SCALE,
      Math.max(1, distance / pinch.startDistance)
    );
    const dx = midX - pinch.startMidX;
    const dy = midY - pinch.startMidY;
    pinch.image.style.transform = `translate3d(${dx}px, ${dy}px, 0) scale(${scale})`;
  };

  const endPinch = () => {
    const pinch = pinchRef.current;
    pinchRef.current = null;
    if (!pinch) {
      return;
    }
    const { image } = pinch;
    image.style.transition = `transform ${PINCH_RELEASE_MS}ms cubic-bezier(0.22, 0.9, 0.3, 1)`;
    image.style.transform = "";
    window.setTimeout(() => {
      image.style.transition = "";
      image.style.willChange = "";
      image.style.zIndex = "";
    }, PINCH_RELEASE_MS);
  };

  const onPointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    if (event.pointerType === "mouse" && event.button !== 0) {
      return;
    }
    if (event.pointerType === "touch") {
      pointersRef.current.set(event.pointerId, {
        x: event.clientX,
        y: event.clientY,
      });
      if (pointersRef.current.size === 2) {
        startPinch();
        return;
      }
      if (pinchRef.current || pointersRef.current.size > 2) {
        return;
      }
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
    const finger = pointersRef.current.get(event.pointerId);
    if (finger) {
      finger.x = event.clientX;
      finger.y = event.clientY;
      if (pinchRef.current) {
        movePinch();
        return;
      }
    }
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
    pointersRef.current.delete(event.pointerId);
    if (pinchRef.current) {
      // 少于两根手指就弹回；剩下那根手指这次不再翻页。
      if (pointersRef.current.size < 2) {
        endPinch();
      }
      return;
    }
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
        const current = itemAt(indexRef.current);
        if (current) {
          onDoubleTap(current.id);
        }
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
    lastVelocityRef.current = Math.abs(velocity);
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
  const windowEnd = Math.min(index + WINDOW_AHEAD, items.length - 1);
  const windowIndices = Array.from(
    { length: Math.max(0, windowEnd - windowStart + 1) },
    (_, k) => windowStart + k
  );

  const toggle = useCallback(
    (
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
    },
    []
  );

  const like = useCallback(
    (id: string, force?: boolean) => toggle(LIKES_KEY, id, setLikes, force),
    [toggle]
  );
  const save = useCallback(
    (id: string) => toggle(SAVES_KEY, id, setSaves),
    [toggle]
  );

  function onDoubleTap(id: string) {
    like(id, true);
    setBurstId(id);
    window.setTimeout(() => setBurstId(null), 700);
  }

  // 下载图片：和截图一样算「想留下这张」的强信号。
  // 手机上优先弹系统分享面板（有「存储图像」，直接进相册）；电脑上直接下载文件。
  const download = useCallback(async (item: FeedItem) => {
    if (!item.local) {
      capturedRef.current.add(item.id);
    }
    try {
      const blob = await fetch(item.src).then((r) => {
        if (!r.ok) {
          throw new Error(String(r.status));
        }
        return r.blob();
      });
      const ext = blob.type.includes("svg")
        ? "svg"
        : blob.type.includes("png")
          ? "png"
          : blob.type.includes("jpeg")
            ? "jpg"
            : "webp";
      const name = `willinglink-${item.id.slice(0, 8)}.${ext}`;
      const file = new File([blob], name, { type: blob.type });
      const touch = window.matchMedia("(pointer: coarse)").matches;
      if (touch && navigator.canShare?.({ files: [file] })) {
        try {
          await navigator.share({ files: [file] });
          return;
        } catch (error) {
          if ((error as Error).name === "AbortError") {
            return;
          }
        }
      }
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = name;
      document.body.append(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 10_000);
    } catch {
      toast("Couldn't download this one. Try again.");
    }
  }, []);

  const share = useCallback(async (item: FeedItem) => {
    // 单张图的永久链接等内容入库后再做，现在先分享首页。
    const url = `${window.location.origin}/`;
    try {
      if (navigator.share) {
        await navigator.share({ title: "WillingLink", url });
        sharedRef.current.add(item.id);
        return;
      }
      await navigator.clipboard.writeText(url);
      sharedRef.current.add(item.id);
      toast("Link copied");
    } catch {
      // 用户取消分享时不提示。
    }
  }, []);

  return (
    <div className={styles.shell}>
      <aside aria-label="Main navigation" className={styles.sidebar}>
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
        {items.length === 0 ? (
          // 第一张还在出：别留一块纯黑，让人知道在画。
          <p className={styles.painting} role="status">
            Painting your first images…
          </p>
        ) : null}
        <div className={styles.track} ref={trackRef}>
          {windowIndices.map((position) => {
            const item = itemAt(position);
            return (
              <Slide
                active={position === index}
                burst={burstId === item.id}
                item={item}
                key={position}
                liked={likes.has(item.id)}
                onLike={like}
                onSave={save}
                onDownload={download}
                onShare={share}
                position={position}
                saved={saves.has(item.id)}
              />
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
