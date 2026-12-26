"use client";

import {
  ChevronDown,
  ChevronUp,
  Compass,
  Download,
  Flag,
  Heart,
  House,
  Radio,
  User,
  Users,
} from "@/app/stream/icons";
import { memo, useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { dollars, SCENE_FEE } from "@/lib/stream/credit/prices";
import { type FeedItem, toFeedItem } from "@/lib/stream/feed-item";
import type { Reason } from "@/lib/stream/moderate/reasons";
import {
  canUseFace,
  type Found,
  type KeepAsk,
  KeepBar,
  KeepQuiz,
  type Kept,
  whoAmI,
} from "./keep";
import { useCredit } from "./credit";
import creditStyles from "./credit.module.css";
import { FullScreenButton, FullView, isWide } from "./full-view";
import { HelperIcon, HelperSheet } from "./helper";
import { Profile } from "./profile";
import { ReportSheet } from "./report";
import {
  loadPicture,
  type Scene,
  SceneBar,
  SceneCircle,
  SceneSheet,
  useScenes,
} from "./scene";
import styles from "./stream.module.css";
import { TopUp } from "./topup";
import { EarnedBar, type Sold, WalletSheet } from "./wallet-sheet";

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
/** 他下载过的图：对他不再盖水印 */
const OWNED = "wl-stream-owned";

/** 场记板：没收藏时上面的小板翘着，收藏的一下转下来砸在大板上。 */
function Clapper({ shut }: { shut: boolean }) {
  return (
    <svg
      aria-hidden="true"
      className={`${styles.clapper} ${shut ? styles.saved : ""}`}
      fill="currentColor"
      height={30}
      viewBox="0 0 24 24"
      width={30}
    >
      <path d="M3 11h18v8.2a1.8 1.8 0 0 1-1.8 1.8H4.8A1.8 1.8 0 0 1 3 19.2Z" />
      <path
        className={shut ? styles.stickShut : styles.stick}
        d="M3.8 6h16.4a.8.8 0 0 1 .8.8v2.6a.8.8 0 0 1-.8.8H3.8a.8.8 0 0 1-.8-.8V6.8a.8.8 0 0 1 .8-.8ZM7.2 6 5 10.2h2.4L9.6 6ZM12.1 6l-2.2 4.2h2.4L14.5 6ZM17 6l-2.2 4.2h2.4L19.4 6Z"
        fillRule="evenodd"
      />
    </svg>
  );
}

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

type SlideProps = {
  item: FeedItem;
  position: number;
  active: boolean;
  liked: boolean;
  saved: boolean;
  burst: boolean;
  onLike: (id: string) => void;
  onSave: (id: string) => void;
  onDownload: (item: FeedItem) => void;
  /** 下载要多少美分。0 是不收，没有是还没问到 */
  cost?: number;
  /** 自己做的那张没有 */
  onReport?: () => void;
  /** 右下角的客服机器人 */
  onHelp?: () => void;
  /** 他已经拥有这张（下载过、自己做的）：不盖水印 */
  clean?: boolean;
  /** 横图：点 Full screen 全屏横着看 */
  onFull?: (item: FeedItem) => void;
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
  onDownload,
  cost,
  onReport,
  onHelp,
  clean,
  onFull,
}: SlideProps) {
  const [wide, setWide] = useState(false);
  // 记哪张没了，不记“这一屏没了”：同一屏会换成别的图
  const [goneId, setGoneId] = useState("");
  const gone = goneId === item.id;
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
            key={item.id}
            hidden={gone}
            onLoad={(event) => setWide(isWide(event.currentTarget))}
            // 图在页面接手之前就加载完了，onLoad 不会再来：挂上时自己量一次
            ref={(img) => {
              if (img?.complete && img.naturalWidth > 0) {
                setWide(isWide(img));
              }
            }}
            onError={(event) => {
              // 还没搬到文件托管的旧图：改从我们自己的地址拿。
              const own = `/api/stream/img/${item.id}`;
              if (event.currentTarget.src.includes(own)) {
                // 两处都没有：多半是看图检查撤下来了（lib/stream/moderate），说一声，不留一个破图标
                setGoneId(item.id);
              } else {
                event.currentTarget.src = own;
              }
            }}
            src={item.src}
          />
          {gone ? (
            <p className={styles.gone}>
              This picture isn&apos;t available. Our automatic safety check may
              have taken it down.
            </p>
          ) : null}
          {/* 他下载过的、自己做的：对他永远不盖水印（老板 2026-12-22，额外给的好处） */}
          {clean ? null : <div aria-hidden className={styles.sign} data-sign />}
          <span className={styles.madeBy}>AI-generated</span>
          {wide && onFull ? (
            <FullScreenButton onClick={() => onFull(item)} />
          ) : null}
          {burst && (
            <Heart aria-hidden className={styles.burst} fill="currentColor" />
          )}
        </div>

        <div className={styles.actions}>
          <div aria-hidden className={styles.avatar}>
            W
          </div>
          <button
            aria-label={liked ? "Forget this one" : "Remember this one"}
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
            {/* 爱心不是“点赞”，是让它记住这张是怎么画的（老板 2026-12-22） */}
            <span className={styles.count}>
              {liked ? "Remembered" : "Remember"}
            </span>
          </button>
          <button
            aria-label={
              cost
                ? `Download without watermark for ${dollars(cost)}`
                : "Download without watermark"
            }
            className={styles.action}
            onClick={() => onDownload(item)}
            type="button"
          >
            <span className={styles.actionIcon}>
              <Download aria-hidden size={28} />
            </span>
            <span className={styles.count}>
              {cost ? dollars(cost) : "Save"}
            </span>
            {/* 刷图时盖着的那层 willinglink 只在网页上，下载到手的没有（老板 2026-12-22：写出来） */}
            <span className={styles.clean}>No watermark</span>
          </button>
          <button
            aria-label="Save and say what you'd like to see"
            aria-pressed={saved}
            className={styles.action}
            onClick={() => onSave(item.id)}
            type="button"
          >
            <span className={styles.actionIcon}>
              <Clapper shut={saved} />
            </span>
            <span className={styles.count}>{saved ? 1 : 0}</span>
          </button>
          {onReport ? (
            <button
              aria-label="Report this picture"
              className={styles.action}
              onClick={onReport}
              type="button"
            >
              <span className={styles.actionIcon}>
                <Flag aria-hidden size={24} />
              </span>
              <span className={styles.count}>Report</span>
            </button>
          ) : null}
          {onHelp ? (
            <button
              aria-label="Help"
              className={styles.action}
              onClick={onHelp}
              type="button"
            >
              <span className={styles.actionIcon}>
                <HelperIcon size={30} />
              </span>
              <span className={styles.count}>Help</span>
            </button>
          ) : null}
        </div>
      </div>
    </section>
  );
});

const VISITOR_KEY = "wl-stream-visitor";
/** 离末尾还剩这么多张时就去领下一批，刷得再快也不断粮。 */
// 真图第一次出要 5–6 秒，提前多要一批，手再快也刷不到还没出好的图。
const PREFETCH_AHEAD = 28;
const BATCH = 10;

/** 赚到的钱，上次告诉他时是多少 */
const EARNED_KEY = "wl-stream-earned";
const NO_PURSE = {
  total: 0,
  inside: 0,
  ready: 0,
  waiting: 0,
  unregistered: false,
};

/** 那一条问过了没有 */
const KEEP_KEY = "wl-stream-keep";

/** 这个浏览器的编号。fresh：里面本来没有，是刚起的。 */
function visitorId(): { id: string; fresh: boolean } {
  try {
    const saved = window.localStorage.getItem(VISITOR_KEY);
    if (saved && /^[a-z0-9-]{8,40}$/.test(saved)) {
      return { id: saved, fresh: false };
    }
    const id = crypto.randomUUID();
    window.localStorage.setItem(VISITOR_KEY, id);
    return { id, fresh: true };
  } catch {
    return { id: crypto.randomUUID(), fresh: true };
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

export function StreamFeed({
  initial = [],
  dmcaEmail = null,
}: {
  initial?: FeedItem[];
  /** 侵权的联系邮箱，没定就不显示 */
  dmcaEmail?: string | null;
}) {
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

  // 服务器渲染时就带来的头几张（已经画好的图），打开就能看，不等接口。
  const [items, setItems] = useState<FeedItem[]>(initial);
  /** 手指想往下翻但后面还没有出好的图 */
  const [waiting, setWaiting] = useState(false);
  // 刷到底了、服务器也说没有更多了（不再自动画新图，老板 2026-12-22）：明明白白告诉他看完了
  const [ended, setEnded] = useState(false);
  const itemsRef = useRef<FeedItem[]>(initial);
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
  /** 认出是老用户以后要做的事、要不要滑出那一条。在下面填上。 */
  const restoreRef = useRef<(found: Found) => void>(() => undefined);
  const askRef = useRef<(ask: KeepAsk) => void>(() => undefined);
  // ---- 数字和付费下载（lib/stream/credit/README.md）----
  const visitor = useCallback(() => visitorRef.current, []);
  const {
    money,
    costs,
    pay,
    signScene,
    refresh: refreshCredit,
    restart: restartCredit,
  } = useCredit(visitor, items, index);
  const left = money?.left ?? null;
  /** 不够了：要多少，充好以后接着做什么 */
  const [short, setShort] = useState<{ need: number; then: () => void } | null>(
    null
  );

  const itemAt = useCallback((i: number) => items[i], [items]);
  /** 还在出图 / 下载中的张数：没好的图不进队列，刷到的永远是已经能看的图。 */
  const loadingRef = useRef(0);
  const pollRef = useRef(0);
  /** 这一页领到过的（还在下载的也算），告诉服务器别重复发 */
  const haveRef = useRef<Set<string>>(new Set());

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
        // 新出的插在已预载的那几张后面、老的储备前面：点赞带来的新图几张就刷到，
        // 后面的储备照样留着，保证手再快也不断档。
        const at = Math.min(
          itemsRef.current.length,
          itemsRef.current.length === 0
            ? 0
            : indexRef.current + WINDOW_AHEAD + 1
        );
        itemsRef.current = [
          ...itemsRef.current.slice(0, at),
          item,
          ...itemsRef.current.slice(at),
        ];
        if (itemsRef.current.length === 1) {
          // 第一张出现时才开始算停留时间。
          enteredAtRef.current = performance.now();
        }
        setItems(itemsRef.current);
        setWaiting(false);
      };
      image.onerror = () => {
        if (attempt >= 6) {
          loadingRef.current -= 1;
          return;
        }
        setTimeout(() => tryLoad(attempt + 1), 2000 * attempt);
      };
      // 第一次直接找文件托管；拿不到（还没搬的旧图）再走我们自己的地址。
      image.src =
        attempt === 0
          ? item.src
          : `/api/stream/img/${item.id}${attempt > 1 ? `?retry=${attempt}` : ""}`;
    };
    tryLoad(0);
  }, []);

  /** 交出攒着的判断，领下一批。 */
  const fetchMore = useCallback(async () => {
    // 最多同时有一批半在出图：够连着供上，又不会把 GPU 前面排成长队。
    if (fetchingRef.current || loadingRef.current >= BATCH) {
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
          have: [
            ...new Set([
              ...haveRef.current,
              ...itemsRef.current.map((item) => item.id),
            ]),
          ].slice(-1000),
          want: BATCH,
          // 储备不到 PREFETCH_AHEAD 张就补到这么多；他自己的新作品不占这个额度，出好就发。
          fill: Math.max(
            0,
            Math.min(
              20,
              PREFETCH_AHEAD - (itemsRef.current.length - indexRef.current - 1)
            )
          ),
        }),
      });
      if (!response.ok) {
        throw new Error(String(response.status));
      }
      const data = (await response.json()) as {
        items?: unknown[];
        pending?: number;
      };
      // 后台还有他的作品在画：隔几秒再来取，出好的会排到前面。
      if ((data.pending ?? 0) > 0 && pollRef.current === 0) {
        pollRef.current = window.setTimeout(() => {
          pollRef.current = 0;
          fetchMore();
        }, 4000);
      }
      const fresh = (data.items ?? [])
        .map(toFeedItem)
        .filter((i): i is FeedItem => i !== null);
      if (fresh.length === 0) {
        if ((data.pending ?? 0) > 0) {
          return;
        }
        if (itemsRef.current.length > 0) {
          setEnded(true);
          return;
        }
        throw new Error("empty");
      }
      setEnded(false);
      for (const item of fresh) {
        haveRef.current.add(item.id);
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
      // 服务器暂时不可用：判断放回去下次再交，过两秒再要（不再塞本地画的图形）。
      pendingRef.current = [...judgments, ...pendingRef.current];
      if (pollRef.current === 0) {
        pollRef.current = window.setTimeout(() => {
          pollRef.current = 0;
          fetchMore();
        }, 2000);
      }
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
    const me = visitorId();
    visitorRef.current = me.id;
    whoAmI(me.id, me.fresh).then((reply) => {
      if (!reply?.kept) {
        restartCredit();
      }
      if (reply?.kept) {
        restoreRef.current({ visitor: reply.visitor, kept: reply.kept });
      } else if (reply?.ask) {
        askRef.current("back");
      }
    });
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
  }, [fetchMore, finalizeJudgment, restartCredit]);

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

  // ---- 双指放大：只放大当前这张图；放大后单指拖动是平移，不翻页 ----
  const pointersRef = useRef(new Map<number, { x: number; y: number }>());
  const zoomRef = useRef({ scale: 1, x: 0, y: 0 });
  const pinchRef = useRef<{
    dist: number;
    scale: number;
    midX: number;
    midY: number;
    x: number;
    y: number;
  } | null>(null);
  const panRef = useRef<{
    id: number;
    x: number;
    y: number;
    ox: number;
    oy: number;
  } | null>(null);

  const activeImage = useCallback(
    () =>
      viewportRef.current?.querySelector<HTMLElement>(
        'section[aria-hidden="false"] img'
      ) ?? null,
    []
  );
  const applyZoom = useCallback(
    (animate: boolean) => {
      const image = activeImage();
      if (!image) {
        return;
      }
      const z = zoomRef.current;
      image.style.transition = animate ? "transform 180ms ease-out" : "none";
      image.style.transform =
        z.scale === 1 && z.x === 0 && z.y === 0
          ? ""
          : `translate3d(${z.x}px, ${z.y}px, 0) scale(${z.scale})`;
    },
    [activeImage]
  );
  const clampZoom = useCallback(() => {
    const z = zoomRef.current;
    const w = viewportRef.current?.clientWidth ?? 0;
    const h = heightRef.current;
    z.scale = Math.max(1, Math.min(5, z.scale));
    const mx = ((z.scale - 1) * w) / 2;
    const my = ((z.scale - 1) * h) / 2;
    z.x = Math.max(-mx, Math.min(mx, z.x));
    z.y = Math.max(-my, Math.min(my, z.y));
  }, []);
  const resetZoom = useCallback(
    (animate: boolean) => {
      zoomRef.current = { scale: 1, x: 0, y: 0 };
      pinchRef.current = null;
      panRef.current = null;
      applyZoom(animate);
    },
    [applyZoom]
  );

  const goTo = useCallback(
    (target: number) => {
      const last = Math.max(0, itemsRef.current.length - 1);
      const next = Math.max(0, Math.min(last, target));
      if (target > last) {
        setWaiting(true);
      } else {
        setWaiting(false);
      }
      const previous = indexRef.current;
      if (next !== previous) {
        finalizeJudgment(previous);
        maxSeenRef.current = Math.max(maxSeenRef.current, previous, next);
        enteredAtRef.current = performance.now();
      }
      if (next !== previous) {
        resetZoom(false);
      }
      indexRef.current = next;
      setIndex(next);
      setOffset(-next * heightRef.current, true);
      if (itemsRef.current.length - next <= PREFETCH_AHEAD) {
        fetchMore();
      }
    },
    [setOffset, finalizeJudgment, fetchMore, resetZoom]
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
      if ((event.target as Element).closest?.("[data-sign], img")) {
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
      // 用带小数的真实高度：每张卡片按 100% 排，clientHeight 会四舍五入成整数，
      // 每翻一页差零点几像素，刷两百多张后画面会整整偏出去近百像素（2026-12-14 实测）。
      heightRef.current = viewport.getBoundingClientRect().height;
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

  const onPointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    if (event.pointerType === "mouse" && event.button !== 0) {
      return;
    }
    pointersRef.current.set(event.pointerId, {
      x: event.clientX,
      y: event.clientY,
    });
    if (pointersRef.current.size >= 2) {
      // 第二根手指落下：放弃翻页拖动，改成捏合放大。
      dragRef.current = null;
      setOffset(-indexRef.current * heightRef.current, true);
      const [a, b] = [...pointersRef.current.values()];
      pinchRef.current = {
        dist: Math.hypot(a.x - b.x, a.y - b.y) || 1,
        scale: zoomRef.current.scale,
        midX: (a.x + b.x) / 2,
        midY: (a.y + b.y) / 2,
        x: zoomRef.current.x,
        y: zoomRef.current.y,
      };
      panRef.current = null;
      return;
    }
    if (zoomRef.current.scale > 1) {
      panRef.current = {
        id: event.pointerId,
        x: event.clientX,
        y: event.clientY,
        ox: zoomRef.current.x,
        oy: zoomRef.current.y,
      };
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
    if (pointersRef.current.has(event.pointerId)) {
      pointersRef.current.set(event.pointerId, {
        x: event.clientX,
        y: event.clientY,
      });
    }
    const pinch = pinchRef.current;
    if (pinch && pointersRef.current.size >= 2) {
      const [a, b] = [...pointersRef.current.values()];
      const z = zoomRef.current;
      z.scale =
        (pinch.scale * (Math.hypot(a.x - b.x, a.y - b.y) || 1)) / pinch.dist;
      z.x = pinch.x + (a.x + b.x) / 2 - pinch.midX;
      z.y = pinch.y + (a.y + b.y) / 2 - pinch.midY;
      clampZoom();
      applyZoom(false);
      return;
    }
    const pan = panRef.current;
    if (pan && pan.id === event.pointerId) {
      zoomRef.current.x = pan.ox + event.clientX - pan.x;
      zoomRef.current.y = pan.oy + event.clientY - pan.y;
      clampZoom();
      applyZoom(false);
      return;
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
      if (pointersRef.current.size < 2) {
        pinchRef.current = null;
        if (zoomRef.current.scale < 1.05) {
          resetZoom(true);
        } else {
          // 剩下的那根手指接着平移。
          const [id, pt] = [...pointersRef.current.entries()][0] ?? [];
          panRef.current =
            id === undefined || !pt
              ? null
              : {
                  id,
                  x: pt.x,
                  y: pt.y,
                  ox: zoomRef.current.x,
                  oy: zoomRef.current.y,
                };
        }
      }
      return;
    }
    if (panRef.current) {
      if (panRef.current.id === event.pointerId) {
        const moved =
          Math.abs(event.clientX - panRef.current.x) > TAP_SLOP ||
          Math.abs(event.clientY - panRef.current.y) > TAP_SLOP;
        panRef.current = null;
        // 放大状态下双击：还原。
        if (!moved) {
          if (event.timeStamp - lastTapRef.current < 300) {
            lastTapRef.current = 0;
            resetZoom(true);
          } else {
            lastTapRef.current = event.timeStamp;
          }
        }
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
      // 正在图上写字时，点一下图就是不写了。
      setSheet(null);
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
      // 正在小框里打字时，字母和方向键是打字用的。
      if (event.target instanceof HTMLTextAreaElement) {
        return;
      }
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
    (id: string, force?: boolean) => {
      if (force ?? !likesRef.current.has(id)) {
        askRef.current("likes");
      }
      toggle(LIKES_KEY, id, setLikes, force);
    },
    [toggle]
  );
  // ---- 场记板 ----
  const {
    scenes,
    say,
    remove: removeScene,
    publish,
    seen: seenScene,
    bring: bringScenes,
  } = useScenes(visitor, signScene);
  // 网站上的图删掉以后（老板 2026-12-22 全删过一次），这台浏览器里还记着的那些，个人页里就不再列出来。
  // 打开页面时问一次服务器还剩哪些；正在画的不动。
  const latestRef = useRef({ likes, scenes });
  latestRef.current = { likes, scenes };
  useEffect(() => {
    // 两样都从这台浏览器里读出来以后再问：等一下下
    const timer = window.setTimeout(() => {
      const { likes: now, scenes: all } = latestRef.current;
      const mine = all.filter((s) => s.state !== "drawing").map((s) => s.id);
      const ids = [...new Set([...now, ...mine])];
      if (ids.length === 0) {
        return;
      }
      fetch("/api/stream/exists", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ ids }),
      })
        .then((res) => (res.ok ? res.json() : null))
        .then((reply: { have?: string[] } | null) => {
          if (!reply?.have) {
            return;
          }
          const have = new Set(reply.have);
          for (const id of mine) {
            if (!have.has(id)) {
              removeScene(id);
            }
          }
          setLikes((before) => {
            const kept = new Set([...before].filter((id) => have.has(id)));
            if (kept.size === before.size) {
              return before;
            }
            writeSet(LIKES_KEY, kept);
            return kept;
          });
        })
        .catch(() => null);
    }, 1500);
    return () => window.clearTimeout(timer);
  }, [removeScene]);
  /** 打开着的小框：对着哪一张说、先填好的话 */
  const [sheet, setSheet] = useState<{ source: string; words: string } | null>(
    null
  );
  // 画成了、没画成，剩的钱会变，再问一次。
  const settled = scenes.map((s) => s.id + s.state).join();
  useEffect(() => {
    if (settled) {
      refreshCredit();
    }
  }, [settled, refreshCredit]);
  /** 说完了，去画。不够就弹充值，他写的话留着；充好了接着画。 */
  const draw = async (words: string, source: string) => {
    const tooLow = () => setShort({ need: SCENE_FEE, then: send });
    const send = async () => {
      setSheet(null);
      askRef.current("pictures");
      const recorded = await say(words, source);
      refreshCredit();
      if (!recorded) {
        setSheet({ source, words });
        tooLow();
      }
    };
    if (left !== null && left < SCENE_FEE) {
      tooLow();
    } else {
      await send();
    }
  };
  const save = useCallback(
    (id: string) => {
      toggle(SAVES_KEY, id, setSaves, true);
      setSheet((open) =>
        open?.source === id ? null : { source: id, words: "" }
      );
    },
    [toggle]
  );
  const retryScene = useCallback(
    (scene: Scene) => {
      removeScene(scene.id);
      const source = scene.source ?? itemsRef.current[indexRef.current]?.id;
      if (source) {
        setSheet({ source, words: scene.words });
      }
    },
    [removeScene]
  );
  // ---- 不登录，但认得你 ----
  const [keep, setKeep] = useState<KeepAsk | "quiz" | null>(null);
  /** “Been here before?” 还能陪他刷几张 */
  const backLeftRef = useRef(5);
  const restore = useCallback(
    ({ visitor: owner, kept }: Found | { visitor: string; kept: Kept }) => {
      visitorRef.current = owner;
      try {
        window.localStorage.setItem(VISITOR_KEY, owner);
        window.localStorage.setItem(KEEP_KEY, "1");
      } catch {
        // 隐私模式写不进去：这次打开期间照样有效。
      }
      setLikes((now) => {
        const all = new Set([...kept.likes, ...now]);
        writeSet(LIKES_KEY, all);
        return all;
      });
      bringScenes(kept.scenes);
      restartCredit();
      setKeep(null);
    },
    [bringScenes, restartCredit]
  );
  restoreRef.current = restore;
  askRef.current = async (ask) => {
    try {
      if (window.localStorage.getItem(KEEP_KEY)) {
        return;
      }
      // 能用脸或指纹才出这一条；回来的老用户，没有脸也还能答题。
      if (ask !== "back" && !(await canUseFace())) {
        return;
      }
      if (ask !== "back") {
        window.localStorage.setItem(KEEP_KEY, "1");
      }
      setKeep((open) => open ?? ask);
    } catch {
      // 浏览器不让记，就不问，免得每次都问。
    }
  };
  const closeKeep = useCallback((said?: string) => {
    setKeep(null);
    if (said) {
      toast(said);
    }
  }, []);
  /** 把一张排到下一张，直接翻过去（图真的到了再翻，不让他看到上一张的残影）。 */
  const showNext = useCallback(
    async (id: string, src: string | undefined) => {
      if (itemsRef.current[indexRef.current]?.id === id) {
        return;
      }
      const loaded = await loadPicture({ id, src });
      if (!loaded) {
        toast("Couldn't open this one. Try again.");
        return;
      }
      const at = Math.min(itemsRef.current.length, indexRef.current + 1);
      const others = itemsRef.current.filter((i, k) => k < at || i.id !== id);
      itemsRef.current = [
        ...others.slice(0, at),
        { id, factory: "latent-v1", genome: null, src: loaded },
        ...others.slice(at),
      ];
      setItems(itemsRef.current);
      goTo(at);
    },
    [goTo]
  );
  /** 点开自己做的。 */
  const openScene = useCallback(
    async (scene: Scene) => {
      seenScene(scene.id);
      await Promise.all([
        showNext(scene.id, scene.src),
        fetch("/api/stream/scene", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ visitor: visitorRef.current, open: scene.id }),
        }).catch(() => null),
      ]);
    },
    [seenScene, showNext]
  );
  // 画好的自己排进信息流的下一张：接着往下刷就刷到了，不用点圆圈（老板 2026-12-20）。
  const queuedRef = useRef(new Set<string>());
  useEffect(() => {
    if (items.length === 0) {
      return;
    }
    for (const scene of scenes) {
      if (
        scene.state !== "ready" ||
        !scene.fresh ||
        !scene.src ||
        queuedRef.current.has(scene.id) ||
        itemsRef.current.some((i) => i.id === scene.id)
      ) {
        continue;
      }
      queuedRef.current.add(scene.id);
      const at = Math.min(itemsRef.current.length, indexRef.current + 1);
      itemsRef.current = [
        ...itemsRef.current.slice(0, at),
        { id: scene.id, factory: "latent-v1", genome: null, src: scene.src },
        ...itemsRef.current.slice(at),
      ];
      setItems(itemsRef.current);
    }
  }, [scenes, items.length]);
  // ---- 个人页 ----
  const [view, setView] = useState<"feed" | "profile">("feed");
  const [visitorShown, setVisitorShown] = useState("");
  const openProfile = useCallback(() => {
    setSheet(null);
    setShort(null);
    setVisitorShown(visitorRef.current);
    setView("profile");
  }, []);
  /** 看完自己那张：拿掉它，回到点开之前那张。圆圈还在，随时能再开。 */
  const closeScene = useCallback(() => {
    const at = indexRef.current;
    finalizeJudgment(at);
    itemsRef.current = itemsRef.current.filter((_, k) => k !== at);
    const back = Math.max(0, at - 1);
    indexRef.current = back;
    maxSeenRef.current = Math.max(back, maxSeenRef.current - 1);
    enteredAtRef.current = performance.now();
    resetZoom(false);
    setItems(itemsRef.current);
    setIndex(back);
    setOffset(-back * heightRef.current, false);
  }, [finalizeJudgment, resetZoom, setOffset]);
  // ---- 赚到钱 ----
  const [walletOpen, setWalletOpen] = useState(false);
  const [sold, setSold] = useState<Sold | null>(null);
  // 从 Coinbase 卖完跳回来（?cashout=coinbase）：问清往哪送多少，打开钱包，点一下就送
  useEffect(() => {
    const url = new URL(window.location.href);
    if (url.searchParams.get("cashout") !== "coinbase") {
      return;
    }
    url.searchParams.delete("cashout");
    window.history.replaceState(null, "", url.href);
    import("./wallet")
      .then((kit) =>
        kit.myPocket().then((pocket) =>
          kit.call<{ order?: Sold | null }>({
            visitor: visitor(),
            step: "sold",
            pocket: pocket?.address,
          })
        )
      )
      .then((reply) => {
        if (reply?.order) {
          setSold(reply.order);
          setWalletOpen(true);
        }
      })
      .catch(() => null);
  }, [visitor]);
  /** 还没刷过脸、又有钱等着收 */
  const [claim, setClaim] = useState(false);
  const earned = money?.earned ?? 0;
  const mustClaim = Boolean(money && !money.face && money.purse.waiting > 0);
  useEffect(() => {
    if (earned === 0) {
      return;
    }
    let before = 0;
    try {
      before = Number(window.localStorage.getItem(EARNED_KEY)) || 0;
      window.localStorage.setItem(EARNED_KEY, String(earned));
    } catch {
      // 记不下来就每次打开说一遍
    }
    if (earned <= before) {
      return;
    }
    if (mustClaim) {
      setClaim(true);
    } else {
      toast(`Someone downloaded your picture. +${dollars(earned - before)}`);
    }
  }, [earned, mustClaim]);
  // ---- 举报 ----
  const [reporting, setReporting] = useState<string | null>(null);
  const openReport = useCallback(() => {
    setSheet(null);
    setReporting(itemsRef.current[indexRef.current]?.id ?? null);
  }, []);
  /** 举报完就把这张从他眼前拿掉，接着看下一张。不记停留时间：那不是喜欢。 */
  const report = useCallback(
    async (id: string, reason: Reason) => {
      const res = await fetch("/api/stream/report", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ visitor: visitorRef.current, id, reason }),
      }).catch(() => null);
      const { state } = (await res?.json().catch(() => null)) ?? {};
      if (!state) {
        toast("That didn't go through. Please try again.");
        return;
      }
      toast(
        state === "noted"
          ? "Thanks. We'll review this picture."
          : "Thanks. This picture is down while we review it."
      );
      setReporting(null);
      const at = itemsRef.current.findIndex((i) => i.id === id);
      if (at < 0) {
        return;
      }
      itemsRef.current = itemsRef.current.filter((i) => i.id !== id);
      const here = Math.max(
        0,
        Math.min(
          itemsRef.current.length - 1,
          at < indexRef.current ? indexRef.current - 1 : indexRef.current
        )
      );
      indexRef.current = here;
      enteredAtRef.current = performance.now();
      resetZoom(false);
      setItems(itemsRef.current);
      setIndex(here);
      setOffset(-here * heightRef.current, false);
      fetchMore();
    },
    [fetchMore, resetZoom, setOffset]
  );
  // 翻页就收起小框。
  const currentId = items[index]?.id;
  const [helping, setHelping] = useState(false);
  // 横图全屏看
  const [full, setFull] = useState<FeedItem | null>(null);
  const closeFull = useCallback(() => setFull(null), []);
  const openHelp = useCallback(() => setHelping(true), []);
  const mine = scenes.find((s) => s.id === currentId && s.state === "ready");
  // 刷到了自己刚画好的那张，就算看过了，圆圈收起来。
  useEffect(() => {
    if (mine?.fresh) {
      seenScene(mine.id);
    }
  }, [mine, seenScene]);
  useEffect(() => {
    if (currentId) {
      setReporting(null);
      setSheet(null);
      setShort(null);
      // 接着刷就收起来，不催他。问老用户的那条多留几张，免得一滑就错过。
      backLeftRef.current -= 1;
      setKeep((open) =>
        open === "quiz" || (open === "back" && backLeftRef.current > 0)
          ? open
          : null
      );
    }
  }, [currentId]);

  function onDoubleTap(id: string) {
    like(id, true);
    setBurstId(id);
    window.setTimeout(() => setBurstId(null), 700);
  }

  // 下载图片：和截图一样算「想留下这张」的强信号。
  // 手机上优先弹系统分享面板（有「存储图像」，直接进相册）；电脑上直接下载文件。
  // 扣钱和取图同时进行：iPhone 只在他点完的几秒里肯弹分享面板。
  const payingRef = useRef(false);
  // 他下载过的图：记在这台浏览器里，以后刷到都不盖水印。换设备时服务器那边也知道（价钱是 0）
  const [owned, setOwned] = useState<Set<string>>(() => new Set());
  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(OWNED) ?? "[]");
      if (Array.isArray(saved)) {
        setOwned(new Set(saved.filter((v) => typeof v === "string")));
      }
    } catch {
      // 读不出来就当没有
    }
  }, []);
  const own = useCallback((id: string) => {
    setOwned((before) => {
      if (before.has(id)) {
        return before;
      }
      const next = new Set(before).add(id);
      try {
        localStorage.setItem(OWNED, JSON.stringify([...next].slice(-2000)));
      } catch {
        // 存不下也不要紧
      }
      return next;
    });
  }, []);
  const download = useCallback(
    async (item: FeedItem) => {
      if (payingRef.current) {
        return;
      }
      payingRef.current = true;
      if (!item.local) {
        capturedRef.current.add(item.id);
      }
      const picture = fetch(item.src)
        .then((r) => (r.ok ? r.blob() : null))
        .catch(() => null);
      const paid = item.local ? null : await pay(item.id);
      payingRef.current = false;
      if (!item.local && paid?.state !== "ok") {
        if (paid?.state === "short") {
          setShort({ need: paid.cents, then: () => download(item) });
        } else if (paid?.state === "paused") {
          toast(
            "Payments are paused for a little while. Your money hasn't moved."
          );
        } else if (paid?.state === "price") {
          toast(
            `This one is ${dollars(paid.cents)}. Tap again to download it.`
          );
        } else {
          toast(
            paid
              ? "This picture is no longer available."
              : "Couldn't download this one. Try again."
          );
        }
        return;
      }
      if (!item.local) {
        own(item.id);
      }
      try {
        const blob = await picture;
        if (!blob) {
          throw new Error("no picture");
        }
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
            if ((error as Error).name === "NotAllowedError") {
              // 等久了，iPhone 不再算他亲手点的：让他再点一下，直接弹存图的框
              toast("Your picture is ready.", {
                duration: 20_000,
                action: {
                  label: "Save",
                  onClick: () =>
                    navigator.share({ files: [file] }).catch(() => null),
                },
              });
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
        toast(
          "Couldn't download this one. Tap again. You won't be charged twice."
        );
      }
    },
    [pay, own]
  );

  return (
    <div className={`${styles.shell} ${sheet ? styles.writing : ""}`}>
      <aside aria-label="Main navigation" className={styles.sidebar}>
        <a className={styles.brand} href="/">
          WillingLink
        </a>
        <nav className={styles.sideNav}>
          <button
            className={view === "feed" ? styles.sideActive : undefined}
            onClick={() => setView("feed")}
            type="button"
          >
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
          <button
            className={view === "profile" ? styles.sideActive : undefined}
            onClick={openProfile}
            type="button"
          >
            <User aria-hidden size={22} /> Profile
          </button>
        </nav>
      </aside>

      <main
        className={styles.feed}
        onPointerCancel={onPointerEnd}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerEnd}
        onWheel={onWheel}
        ref={viewportRef}
      >
        {waiting && items.length > 0 ? (
          ended ? (
            <div className={styles.caughtUp} role="status">
              <strong>You're all caught up</strong>
              <span>No more pictures</span>
              <button
                className={styles.startScene}
                onClick={() => setSheet({ source: "", words: "" })}
                type="button"
              >
                <Clapper shut={false} />
                Make one
              </button>
            </div>
          ) : (
            <p className={styles.waiting} role="status">
              Loading more…
            </p>
          )
        ) : null}
        {items.length === 0 ? (
          // 不再自动画图（老板 2026-12-22）：信息流空的时候，只能他自己用场记板说一句开始。
          <div className={styles.painting} role="status">
            <p>No pictures yet.</p>
            <button
              className={styles.startScene}
              onClick={() => setSheet({ source: "", words: "" })}
              type="button"
            >
              <Clapper shut={false} />
              Make one
            </button>
          </div>
        ) : null}
        <div className={styles.track} ref={trackRef}>
          {windowIndices.map((position) => {
            const item = itemAt(position);
            return (
              <Slide
                active={position === index}
                burst={burstId === item.id}
                clean={
                  item.local ||
                  owned.has(item.id) ||
                  costs.get(item.id) === 0 ||
                  scenes.some((s) => s.id === item.id)
                }
                cost={costs.get(item.id)}
                item={item}
                key={position}
                liked={likes.has(item.id)}
                onDownload={download}
                onLike={like}
                onReport={
                  item.local || scenes.some((s) => s.id === item.id)
                    ? undefined
                    : openReport
                }
                onFull={setFull}
                onHelp={openHelp}
                onSave={save}
                position={position}
                saved={saves.has(item.id)}
              />
            );
          })}
        </div>
      </main>

      <SceneCircle
        onGone={removeScene}
        onOpen={(scene) => {
          setView("feed");
          return openScene(scene);
        }}
        onRetry={(scene) => {
          setView("feed");
          retryScene(scene);
        }}
        scenes={scenes}
      />
      {view === "profile" ? (
        <Profile
          comingSoon={comingSoon}
          onWallet={money ? () => setWalletOpen(true) : null}
          likes={[...likes]}
          onOpenLiked={(id) => {
            setView("feed");
            showNext(id, undefined);
          }}
          onOpenScene={(scene) => {
            setView("feed");
            openScene(scene);
          }}
          scenes={scenes}
          visitor={visitorShown}
        />
      ) : null}
      {mine && !sheet && view === "feed" ? (
        <SceneBar
          key={mine.id}
          onClose={closeScene}
          onDownload={() => download(items[index])}
          onPublish={async (on) => {
            toast(await publish(mine.id, on));
          }}
          scene={mine}
        />
      ) : null}
      {reporting ? (
        <ReportSheet
          dmcaEmail={dmcaEmail}
          onClose={() => setReporting(null)}
          onReport={(reason) => report(reporting, reason)}
        />
      ) : null}
      {full ? (
        <FullView
          clean={
            Boolean(full.local) ||
            owned.has(full.id) ||
            costs.get(full.id) === 0 ||
            scenes.some((s) => s.id === full.id)
          }
          onClose={closeFull}
          src={full.src}
        />
      ) : null}
      {helping ? (
        <HelperSheet
          onClose={() => setHelping(false)}
          onScreen={currentId && !items[index]?.local ? currentId : null}
          visitor={visitor}
        />
      ) : null}
      {sheet && !reporting ? (
        <SceneSheet
          priced={money !== null}
          visitor={visitor}
          initialWords={sheet.words}
          key={`${sheet.source}${sheet.words}`}
          onClose={() => setSheet(null)}
          onSay={(words) => {
            draw(words, sheet.source);
          }}
          onUnsave={() => {
            toggle(SAVES_KEY, sheet.source, setSaves, false);
            setSheet(null);
          }}
        />
      ) : null}

      {left === null ? null : (
        <p
          aria-label={`Balance ${dollars(left)}`}
          className={`${creditStyles.left} ${view === "profile" ? creditStyles.aside : ""}`}
        >
          {dollars(left)}
        </p>
      )}
      {short ? (
        <TopUp
          left={left ?? 0}
          need={short.need}
          onAdded={async () => {
            setShort(null);
            await refreshCredit();
            short.then();
          }}
          onClose={() => setShort(null)}
          purse={money?.purse ?? NO_PURSE}
          visitor={visitor}
        />
      ) : null}
      {walletOpen && money && !short ? (
        <WalletSheet
          money={money}
          onAdd={() => {
            setWalletOpen(false);
            setShort({ need: 0, then: () => undefined });
          }}
          onChanged={refreshCredit}
          onClose={() => {
            setWalletOpen(false);
            setSold(null);
          }}
          sold={sold}
          visitor={visitor}
        />
      ) : null}
      {claim && money && !short && !walletOpen && !sheet && !reporting ? (
        <EarnedBar
          money={money}
          onDone={(said) => {
            setClaim(false);
            closeKeep(said);
            refreshCredit();
          }}
          visitor={visitor}
        />
      ) : null}
      {keep &&
      keep !== "quiz" &&
      !claim &&
      !walletOpen &&
      !short &&
      !sheet &&
      !reporting &&
      view === "feed" ? (
        <KeepBar
          ask={keep}
          onDone={closeKeep}
          onFound={(found) => {
            restore(found);
            toast("Welcome back");
          }}
          onQuiz={() => setKeep("quiz")}
          visitor={visitor}
        />
      ) : null}
      {keep === "quiz" ? (
        <KeepQuiz
          onClose={closeKeep}
          onFound={(found) => {
            restore(found);
            toast("Welcome back");
          }}
          visitor={visitor}
        />
      ) : null}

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
        <button
          className={view === "feed" ? styles.bottomActive : undefined}
          onClick={() => setView("feed")}
          type="button"
        >
          <House aria-hidden size={24} />
          <span>Home</span>
        </button>
        <button
          className={view === "profile" ? styles.bottomActive : undefined}
          onClick={openProfile}
          type="button"
        >
          <User aria-hidden size={24} />
          <span>Profile</span>
        </button>
      </nav>
    </div>
  );
}
