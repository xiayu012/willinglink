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

export function StreamFeed({ items }: { items: StreamItem[] }) {
  const feedRef = useRef<HTMLDivElement>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const [likes, setLikes] = useState<Set<string>>(new Set());
  const [saves, setSaves] = useState<Set<string>>(new Set());
  const [burstId, setBurstId] = useState<string | null>(null);

  useEffect(() => {
    setLikes(readSet(LIKES_KEY));
    setSaves(readSet(SAVES_KEY));
  }, []);

  // 用 IntersectionObserver 判断当前停在哪一张，给电脑端上下箭头用。
  useEffect(() => {
    const feed = feedRef.current;
    if (!feed) {
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setActiveIndex(Number((entry.target as HTMLElement).dataset.index));
          }
        }
      },
      { root: feed, threshold: 0.6 }
    );
    for (const slide of feed.querySelectorAll("[data-index]")) {
      observer.observe(slide);
    }
    return () => observer.disconnect();
  }, []);

  const scrollToIndex = useCallback(
    (index: number) => {
      const feed = feedRef.current;
      if (!feed) {
        return;
      }
      const clamped = Math.max(0, Math.min(items.length - 1, index));
      const slide = feed.querySelector<HTMLElement>(
        `[data-index="${clamped}"]`
      );
      slide?.scrollIntoView({ behavior: "smooth", block: "start" });
    },
    [items.length]
  );

  // 电脑端键盘上下键切换。
  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.key === "ArrowDown") {
        event.preventDefault();
        scrollToIndex(activeIndex + 1);
      } else if (event.key === "ArrowUp") {
        event.preventDefault();
        scrollToIndex(activeIndex - 1);
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [activeIndex, scrollToIndex]);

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

  const onDoubleClick = (id: string) => {
    like(id, true);
    setBurstId(id);
    window.setTimeout(() => setBurstId(null), 700);
  };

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

      <main className={styles.feed} ref={feedRef}>
        {items.map((item, index) => {
          const liked = likes.has(item.id);
          const saved = saves.has(item.id);
          return (
            <section
              aria-label={item.caption}
              className={styles.slide}
              data-index={index}
              key={item.id}
            >
              <div className={styles.stage}>
                <div
                  className={styles.media}
                  onDoubleClick={() => onDoubleClick(item.id)}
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
                      loading={index < 2 ? "eager" : "lazy"}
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
      </main>

      <div className={styles.stepper}>
        <button
          aria-label="Previous"
          disabled={activeIndex === 0}
          onClick={() => scrollToIndex(activeIndex - 1)}
          type="button"
        >
          <ChevronUp aria-hidden size={24} />
        </button>
        <button
          aria-label="Next"
          disabled={activeIndex >= items.length - 1}
          onClick={() => scrollToIndex(activeIndex + 1)}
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
