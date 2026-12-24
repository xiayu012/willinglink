"use client";

// 不够了，当场弹出来的充值（老板 2026-12-21：“等到要花钱的时候，就瞬间弹出来充值的页面”）。
// 按钮用他认得的付款方式起名，一样大，越多人用的越靠前；背后走哪家他不用管。规矩见 lib/stream/wallet/README.md。
import { Copy, X } from "@/app/stream/icons";
import { useCallback, useEffect, useRef, useState } from "react";
import { dollars, TOP_UP } from "@/lib/stream/credit/prices";
import type { Method, Purse } from "@/lib/stream/wallet";
import type { Away } from "./wallet";
import { wallet } from "./credit";
import styles from "./credit.module.css";

/** app：他从自己的 App 里转过来，我们只给地址 */
type Way = { name: string; method: Method | "app" };
/** Apple Pay 只有苹果设备有，Google Pay 反过来：点不通的不摆出来 */
function ways(): Way[] {
  const apple = /iPhone|iPad|Macintosh/.test(navigator.userAgent);
  return [
    apple
      ? { name: "Apple Pay", method: "apple" }
      : { name: "Google Pay", method: "google" },
    { name: "Debit card", method: "card" },
    { name: "Cash App", method: "app" },
    { name: "Robinhood", method: "app" },
    { name: "Coinbase", method: "app" },
    // 写 ACH：美国人从工资单、账单上认得（老板 2026-12-22）
    { name: "Bank (ACH)", method: "bank" },
    // 别的能转出 USDC 的 App 或钱包（Kraken、MetaMask 之类）：给地址就行
    { name: "Other app", method: "app" },
  ];
}
/**
 * 点一下就打开那个 App（老板 2026-12-22：别让人读字、别让人自己去找 App）。
 * 两家都没有公开能直接填好地址去发 USDC 的链接，所以先把地址放进剪贴板，再打开 App，他粘贴就行。
 * 用的是网址：装了 App 就打开 App，没装就打开它们的网站，不会报错。
 */
const OPEN: Record<string, string> = {
  "Cash App": "https://cash.app/launch",
  Robinhood: "https://robinhood.com/",
  Coinbase: "https://www.coinbase.com/",
};
const short = (a: string) => `${a.slice(0, 6)}…${a.slice(-4)}`;
/** 每隔几秒看一次钱到了没有 */
const LOOK_MS = 4000;
const OFF = "Adding money isn't available right now.";

export function TopUp({
  left,
  need,
  purse,
  visitor,
  onAdded,
  onClose,
}: {
  left: number;
  /** 他要做的那件事多少钱。只是来充值的就是 0 */
  need: number;
  purse: Purse;
  visitor: () => string;
  onAdded: () => void;
  onClose: () => void;
}) {
  type Kit = Awaited<ReturnType<typeof wallet>>;
  type Prepared = Awaited<ReturnType<Kit["prepare"]>>;
  const kitRef = useRef<Kit | null>(null);
  const readyRef = useRef<Prepared>(null);
  const [state, setState] = useState<"loading" | "open" | "off">("loading");
  /** 刷过脸以后才有：他钱包的地址 */
  const [address, setAddress] = useState("");
  const [picked, setPicked] = useState<Way | null>(null);
  /** 付款窗口的地址 */
  const [url, setUrl] = useState("");
  /** Coinbase 的小窗口直接放在这一页里（Apple Pay 不用注册 Coinbase） */
  const [embed, setEmbed] = useState("");
  const [busy, setBusy] = useState(false);
  const [waiting, setWaiting] = useState(false);
  const [say, setSay] = useState("");
  const [copied, setCopied] = useState(false);
  /** 简易钱包：这台设备没有手机解锁，或者他不想用。钱就放在这个浏览器里 */
  const [simple, setSimple] = useState(false);
  /** 手机解锁没弹出来：给他换简易钱包的路 */
  const [noUnlock, setNoUnlock] = useState(false);
  /** 钱本来就够，只是答应的额度用完了，或者换了设备：再刷一次脸就行 */
  const enough = need > 0 && left >= need && purse.total > 0;

  useEffect(() => {
    let live = true;
    (async () => {
      const kit = await wallet();
      const ready = await kit.prepare(visitor());
      if (live) {
        kitRef.current = kit;
        readyRef.current = ready;
        // 有刷脸钱包的照旧；没有、这台设备又解不了锁的，直接用简易钱包
        setSimple(Boolean(ready && !ready.face && !ready.unlock));
        setState(ready ? "open" : "off");
      }
    })().catch(() => live && setState("off"));
    return () => {
      live = false;
    };
  }, [visitor]);

  const askingRef = useRef(false);
  const arrived = useCallback(async () => {
    const kit = kitRef.current;
    const pocket = await kit?.myPocket();
    if (!(kit && pocket)) {
      return false;
    }
    const ask = () =>
      kit.call<Purse>({
        visitor: visitor(),
        step: "ready",
        pocket: pocket.address,
      });
    // 别的链上来的钱，先搬回 Polygon（他不用选链，也不用再点什么）
    const away = await kit.call<{ away?: Away[] }>({
      visitor: visitor(),
      step: "away",
      pocket: pocket.address,
    });
    for (const one of away?.away ?? []) {
      await kit.moveHome(visitor(), one).catch(() => false);
    }
    let now = await ask();
    // 从 App 转来的钱先到这台设备的小钥匙钱包；开了刷脸钱包的，收进去才能花
    const face = readyRef.current?.face;
    if (now && face && now.waiting > 0) {
      await kit.collect(visitor(), face, now.waiting).catch(() => false);
      now = await ask();
    }
    return Boolean(now && now.ready > (enough ? 0 : purse.total));
  }, [visitor, purse.total, enough]);
  /** 钱到了没有。到了就准备好，接着做他刚才要做的事。 */
  const check = useCallback(async () => {
    // 上一次还没问完就不再问：登记要好几秒
    if (askingRef.current) {
      return false;
    }
    askingRef.current = true;
    try {
      return await arrived();
    } finally {
      askingRef.current = false;
    }
  }, [arrived]);

  /** 刷脸：没有钱包就开一个，再答应这台设备能花多少。一次充值只做一回。 */
  const useFace = async (): Promise<string> => {
    const [kit, ready] = [kitRef.current, readyRef.current];
    if (address || !(kit && ready)) {
      return address;
    }
    if (simple) {
      setAddress(ready.pocket.address);
      return ready.pocket.address;
    }
    const face = await kit.openWallet(visitor(), ready).catch((error) => {
      setNoUnlock(true);
      throw error;
    });
    if (!face) {
      throw new Error("no wallet");
    }
    // 钱包已经有了：下面要是没成，再点时直接从签字开始。
    readyRef.current = { ...ready, face, options: null };
    if (purse.waiting > 0) {
      await kit.collect(visitor(), face, purse.waiting);
    }
    if (
      !(await kit.allow(
        visitor(),
        face,
        ready.pocket,
        purse.total + (enough ? 0 : TOP_UP)
      ))
    ) {
      throw new Error("not allowed");
    }
    // 从 App 转钱用小钥匙钱包的地址：哪条链来的钱，它都能自己签字搬回来、收进刷脸钱包
    setAddress(ready.pocket.address);
    return ready.pocket.address;
  };
  const run = async (work: () => Promise<void>) => {
    setBusy(true);
    setSay("");
    try {
      await work();
    } catch {
      setSay("That didn't work. Try again.");
    } finally {
      setBusy(false);
    }
  };
  const again = () =>
    run(async () => {
      await useFace();
      if (!(await check())) {
        throw new Error("not ready");
      }
      onAdded();
    });
  const choose = (way: Way) =>
    run(async () => {
      await useFace();
      if (way.method !== "app") {
        const reply = await kitRef.current?.call<{
          url?: string;
          embed?: boolean;
        }>({
          visitor: visitor(),
          step: "topup",
          cents: TOP_UP,
          method: way.method,
        });
        if (!reply?.url) {
          throw new Error("no window");
        }
        if (reply.embed) {
          setEmbed(reply.url);
          setWaiting(true);
        } else {
          setUrl(reply.url);
        }
      } else {
        setWaiting(true);
      }
      setPicked(way);
    });

  // Coinbase 小窗口里的事：付成了就接着等钱到；取消或出错就回到选付款方式
  useEffect(() => {
    if (!embed) {
      return;
    }
    const hear = (event: MessageEvent) => {
      if (!/(^|\.)coinbase\.com$/.test(new URL(event.origin).hostname)) {
        return;
      }
      const said = (() => {
        try {
          return typeof event.data === "string"
            ? JSON.parse(event.data)
            : event.data;
        } catch {
          return null;
        }
      })() as { eventName?: string; data?: { errorMessage?: string } } | null;
      const name = said?.eventName ?? "";
      if (
        /cancel|commit_error|session_error|load_error|validate_merchant_error/.test(
          name
        )
      ) {
        setEmbed("");
        setPicked(null);
        setWaiting(false);
        if (!/cancel/.test(name)) {
          setSay(said?.data?.errorMessage || "That didn't work. Try again.");
        }
      }
    };
    window.addEventListener("message", hear);
    return () => window.removeEventListener("message", hear);
  }, [embed]);

  useEffect(() => {
    if (!waiting) {
      return;
    }
    let live = true;
    const timer = window.setInterval(async () => {
      if (
        live &&
        document.visibilityState === "visible" &&
        (await check()) &&
        live
      ) {
        live = false;
        onAdded();
      }
    }, LOOK_MS);
    return () => {
      live = false;
      window.clearInterval(timer);
    };
  }, [waiting, check, onAdded]);

  const app = picked?.method === "app" ? picked.name : null;
  const title = app
    ? app === "Other app"
      ? "Send from your app"
      : `Send from ${app}`
    : enough
      ? "Confirm it's you to keep going"
      : "Add money to keep going";
  return (
    <section
      aria-label={title}
      aria-modal="true"
      className={styles.topup}
      role="dialog"
    >
      <button
        aria-label="Close"
        className={styles.close}
        onClick={onClose}
        type="button"
      >
        <X aria-hidden size={22} />
      </button>
      <h2>{title}</h2>
      {app ? (
        <>
          <p className={styles.network}>
            USDC · any network except <strong>Solana</strong>
          </p>
          {OPEN[app] ? (
            <a
              className={styles.add}
              href={OPEN[app]}
              onClick={() => {
                // 先复制，App 打开以后他直接粘贴
                navigator.clipboard.writeText(address).catch(() => null);
                setCopied(true);
              }}
              rel="noopener"
              target="_blank"
            >
              Copy address and open {app}
            </a>
          ) : (
            <button
              className={styles.add}
              onClick={() => {
                navigator.clipboard.writeText(address).catch(() => null);
                setCopied(true);
              }}
              type="button"
            >
              {copied ? "Copied" : "Copy address"}
            </button>
          )}
          <button
            aria-label={`Copy address ${address}`}
            className={styles.short}
            onClick={() => {
              navigator.clipboard.writeText(address).catch(() => null);
              setCopied(true);
            }}
            type="button"
          >
            {copied ? "Copied" : short(address)}
            <Copy aria-hidden size={14} />
          </button>
        </>
      ) : (
        <p>
          {need > 0
            ? `This costs ${dollars(need)}. You have ${dollars(left)}.`
            : `You have ${dollars(left)}.`}
        </p>
      )}
      {state === "off" ? (
        <p role="alert">{OFF}</p>
      ) : enough ? (
        <button
          className={styles.add}
          disabled={busy || state === "loading"}
          onClick={again}
          type="button"
        >
          {busy ? "One moment…" : "Continue"}
        </button>
      ) : picked && embed ? (
        <iframe
          allow="payment"
          className={styles.coinbase}
          referrerPolicy="no-referrer"
          sandbox="allow-scripts allow-same-origin allow-forms allow-popups"
          src={embed}
          title="Coinbase"
        />
      ) : picked ? (
        url && !app ? (
          <a
            className={styles.add}
            href={url}
            onClick={() => {
              setWaiting(true);
              // 付款窗口只能打开一次
              setUrl("");
              setPicked(null);
            }}
            rel="noopener"
            target="_blank"
          >
            Pay {dollars(TOP_UP)} with {picked.name}
          </a>
        ) : null
      ) : (
        <>
          <div className={styles.ways}>
            {ways().map((way) => (
              <button
                disabled={busy || state === "loading"}
                key={way.name}
                onClick={() => choose(way)}
                type="button"
              >
                {way.name}
              </button>
            ))}
          </div>
          <p className={styles.fine}>
            You add {dollars(TOP_UP)}. The payment company may keep a small fee.{" "}
            <a href="/picture-terms" rel="noopener" target="_blank">
              Terms and refunds
            </a>
            {simple
              ? " Your money stays in this browser. If you clear it, the money is gone."
              : null}
          </p>
          {noUnlock && !simple ? (
            <button
              className={styles.plain}
              onClick={() => {
                setSimple(true);
                setNoUnlock(false);
                setSay("");
              }}
              type="button"
            >
              No phone lock? Keep the money in this browser instead
            </button>
          ) : null}
        </>
      )}
      {waiting ? (
        <p className={styles.fine} role="status">
          Waiting for your money…
        </p>
      ) : null}
      {say ? <p role="alert">{say}</p> : null}
    </section>
  );
}
