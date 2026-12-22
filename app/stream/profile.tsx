"use client";

// 个人页（老板 2026-12-20，版式照抖音的个人页）。现在只开了两格：场记板做过的、点赞过的。
// 都记在这个浏览器里，只有他自己看得到。其余的按钮点了都说“正在做”。
import { Grid3x3, Heart, Lock, Menu, Pencil, Plus, User } from "@/app/stream/icons";
import { useEffect, useState } from "react";
import type { Scene } from "./scene";
import styles from "./profile.module.css";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

type Tab = "made" | "liked";

/** 场记板图标：跟信息流右边那个一样，合着的。 */
function Clapper({ size = 24 }: { size?: number }) {
  return (
    <svg aria-hidden fill="currentColor" height={size} viewBox="0 0 24 24" width={size}>
      <path d="M3 11h18v8.2a1.8 1.8 0 0 1-1.8 1.8H4.8A1.8 1.8 0 0 1 3 19.2Z" />
      <path
        d="M3.8 6h16.4a.8.8 0 0 1 .8.8v2.6a.8.8 0 0 1-.8.8H3.8a.8.8 0 0 1-.8-.8V6.8a.8.8 0 0 1 .8-.8ZM7.2 6 5 10.2h2.4L9.6 6ZM12.1 6l-2.2 4.2h2.4L14.5 6ZM17 6l-2.2 4.2h2.4L19.4 6Z"
        fillRule="evenodd"
      />
    </svg>
  );
}

function Tile({
  src,
  label,
  drawing,
  published,
  onOpen,
}: {
  src: string;
  label: string;
  drawing?: boolean;
  published?: boolean;
  onOpen: () => void;
}) {
  const [gone, setGone] = useState(false);
  // 撤下来、删掉了的图拿不到，格子就不留。
  if (gone) {
    return null;
  }
  return (
    <li>
      <button
        aria-label={label}
        className={styles.tile}
        disabled={drawing}
        onClick={onOpen}
        type="button"
      >
        {drawing ? (
          <span className={styles.drawing} />
        ) : (
          // biome-ignore lint/performance/noImgElement: 小图直接从文件托管拿
          <img
            alt=""
            decoding="async"
            loading="lazy"
            onError={() => setGone(true)}
            src={src}
          />
        )}
        {drawing || published === undefined ? null : (
          <span className={styles.badge}>
            {published ? "Public" : <Lock aria-label="Only you" size={13} />}
          </span>
        )}
      </button>
    </li>
  );
}

/** 右上角三条杠：条款和隐私收在里面，不摆在外面（老板 2026-12-21）。 */
function More({ onWallet }: { onWallet: (() => void) | null }) {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!open) {
      return;
    }
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);
  return (
    <div className={styles.more}>
      <button
        aria-expanded={open}
        aria-label="Menu"
        className={styles.icon}
        onClick={() => setOpen((now) => !now)}
        type="button"
      >
        <Menu aria-hidden size={24} />
      </button>
      {open ? (
        <>
          <button
            aria-label="Close menu"
            className={styles.behind}
            onClick={() => setOpen(false)}
            tabIndex={-1}
            type="button"
          />
          <nav aria-label="More" className={styles.menu}>
            {onWallet ? (
              <button
                onClick={() => {
                  setOpen(false);
                  onWallet();
                }}
                type="button"
              >
                Wallet
              </button>
            ) : null}
            <a href="/picture-terms">Terms</a>
            <a href="/privacy">Privacy</a>
          </nav>
        </>
      ) : null}
    </div>
  );
}

export function Profile({
  visitor,
  scenes,
  likes,
  onOpenScene,
  onOpenLiked,
  onWallet,
  comingSoon,
}: {
  visitor: string;
  scenes: Scene[];
  likes: string[];
  onOpenScene: (scene: Scene) => void;
  onOpenLiked: (id: string) => void;
  /** 还没对他开始收钱就没有 */
  onWallet: (() => void) | null;
  comingSoon: (label: string) => void;
}) {
  const [tab, setTab] = useState<Tab>("made");
  const made = scenes
    .filter((s) => s.state !== "declined")
    .slice()
    .reverse();
  const liked = likes.filter((id) => UUID.test(id)).reverse();
  const tabs: [string, React.ReactNode, Tab | null][] = [
    ["Posts", <Grid3x3 aria-hidden key="p" size={24} />, null],
    ["Private", <Lock aria-hidden key="l" size={24} />, null],
    ["Made with the clapperboard", <Clapper key="c" />, "made"],
    ["Remembered", <Heart aria-hidden key="h" size={24} />, "liked"],
  ];
  const empty =
    tab === "made"
      ? "Pictures you make with the clapperboard show up here."
      : "Pictures you like show up here.";
  const shown = tab === "made" ? made.length : liked.length;

  return (
    <section aria-label="Your profile" className={styles.page}>
      <header className={styles.top}>
        <button
          aria-label="Edit profile"
          className={styles.icon}
          onClick={() => comingSoon("Editing your profile")}
          type="button"
        >
          <Pencil aria-hidden size={22} />
        </button>
        <More onWallet={onWallet} />
      </header>
      <div className={styles.head}>
        <div className={styles.who}>
          <button
            className={styles.pill}
            onClick={() => comingSoon("Names")}
            type="button"
          >
            <Plus aria-hidden size={16} strokeWidth={2.5} /> Add name
          </button>
          <p className={styles.handle}>@{visitor.slice(0, 8) || "you"}</p>
          <dl className={styles.stats}>
            <div>
              <dt>Made</dt>
              <dd>{made.length}</dd>
            </div>
            <div>
              <dt>Remembered</dt>
              <dd>{liked.length}</dd>
            </div>
            <div>
              <dt>Public</dt>
              <dd>{made.filter((s) => s.published).length}</dd>
            </div>
          </dl>
        </div>
        <button
          aria-label="Add a profile picture"
          className={styles.avatar}
          onClick={() => comingSoon("Profile pictures")}
          type="button"
        >
          <User aria-hidden size={44} strokeWidth={1.5} />
          <span className={styles.plus}>
            <Plus aria-hidden size={16} strokeWidth={3} />
          </span>
        </button>
      </div>
      <button
        className={`${styles.pill} ${styles.bio}`}
        onClick={() => comingSoon("Bios")}
        type="button"
      >
        <Plus aria-hidden size={16} strokeWidth={2.5} /> Add bio
      </button>

      <div aria-label="Your pictures" className={styles.tabs} role="tablist">
        {tabs.map(([label, icon, key]) => (
          <button
            aria-label={label}
            aria-selected={key === tab}
            className={key === tab ? styles.on : undefined}
            key={label}
            onClick={() => (key ? setTab(key) : comingSoon(label))}
            role="tab"
            type="button"
          >
            {icon}
          </button>
        ))}
      </div>

      {shown === 0 ? (
        <p className={styles.empty}>
          {tab === "made" ? <Clapper size={36} /> : <Heart aria-hidden size={36} />}
          <span>{empty}</span>
        </p>
      ) : (
        <ul className={styles.grid} role="tabpanel">
          {tab === "made"
            ? made.map((scene) => (
                <Tile
                  drawing={scene.state === "drawing"}
                  key={scene.id}
                  label={scene.words}
                  onOpen={() => onOpenScene(scene)}
                  published={Boolean(scene.published)}
                  src={scene.src ?? `/api/stream/img/${scene.id}`}
                />
              ))
            : liked.map((id) => (
                <Tile
                  key={id}
                  label="A picture you liked"
                  onOpen={() => onOpenLiked(id)}
                  src={`/api/stream/img/${id}`}
                />
              ))}
        </ul>
      )}
    </section>
  );
}
