"use client";

// 三条杠里的 Wallet：还剩多少、赚了多少、充值、把钱转到自己别处的钱包。
import { X } from "@/app/stream/icons";
import { useState } from "react";
import { isAddress } from "viem";
import {
  CASH_OUT_FEE,
  CASH_OUT_MIN,
  dollars,
} from "@/lib/stream/credit/prices";
import { type Money, wallet } from "./credit";
import styles from "./credit.module.css";
import { faceName } from "./keep";

// 提现（老板 2026-12-22）：换成美元交给别家按美国法律办，身份也是他们认证。我们只把 USDC 转过去。
// 这几家都收 Polygon 上的 USDC（2026-12-22 查过）；Cash App 收到直接变美元。
// Coinbase 点一下就跳过去卖（Offramp），回来点一下送过去。别的贴一次地址，记在这台浏览器里，下次点一下就提。
const APPS = ["Cash App", "Coinbase", "Robinhood", "Other wallet"] as const;
type App = (typeof APPS)[number];
const OPEN: Partial<Record<App, string>> = {
  "Cash App": "https://cash.app/launch",
  Robinhood: "https://robinhood.com/",
};
const WHERE: Partial<Record<App, string>> = {
  "Cash App": "Deposit USDC · Polygon · copy",
  Robinhood: "USDC · Receive · Polygon · copy",
};
const saved = (app: App) =>
  typeof localStorage === "undefined"
    ? null
    : localStorage.getItem(`wl-cashout-${app}`);
const short = (a: string) => `${a.slice(0, 6)}…${a.slice(-4)}`;

/** Coinbase 那边点了卖、跳回来时，用这个打开 */
export type Sold = { to: `0x${string}`; cents: number };

export function WalletSheet({
  money,
  visitor,
  sold,
  onAdd,
  onChanged,
  onClose,
}: {
  money: Money;
  visitor: () => string;
  sold?: Sold | null;
  onAdd: () => void;
  onChanged: () => void;
  onClose: () => void;
}) {
  const [to, setTo] = useState("");
  const [busy, setBusy] = useState(false);
  const [say, setSay] = useState("");
  const [app, setApp] = useState<App | null>(sold ? "Coinbase" : null);
  const [editing, setEditing] = useState(false);
  const { purse, gift, earned, face: hasFace } = money;
  // 钱包里的加上送的满 $1 才能提；送的提不走
  const can = purse.total > CASH_OUT_FEE && purse.total + gift >= CASH_OUT_MIN;
  const remembered = app && app !== "Coinbase" ? saved(app) : null;
  const target = sold?.to ?? (editing ? to.trim() : (remembered ?? to.trim()));
  // Coinbase 要的是整整那么多：钱不够就不送，免得钱卡在 Coinbase
  const amount = sold ? sold.cents + CASH_OUT_FEE : purse.total;

  const send = async () => {
    setBusy(true);
    setSay("");
    try {
      const kit = await wallet();
      const out = target as `0x${string}`;
      if (hasFace) {
        const ready = await kit.prepare(visitor());
        const face = ready && (await kit.openWallet(visitor(), ready));
        if (!face) {
          throw new Error("no wallet");
        }
        if (purse.waiting > 0) {
          await kit.collect(visitor(), face, purse.waiting);
        }
        if (!(await kit.sendOut(visitor(), face, out, amount))) {
          throw new Error("not sent");
        }
      } else if (!(await kit.sendOutPocket(visitor(), out, amount))) {
        // 简易钱包：钱就在这台浏览器的小钥匙钱包里，不用刷脸
        throw new Error("not sent");
      }
      if (app && app !== "Coinbase") {
        localStorage.setItem(`wl-cashout-${app}`, out);
      }
      setTo("");
      setEditing(false);
      setApp(null);
      setSay(
        `${dollars(amount - CASH_OUT_FEE)} sent${app ? ` to ${app}` : ""}.`
      );
      onChanged();
    } catch {
      setSay("That didn't go through. Your money hasn't moved.");
    } finally {
      setBusy(false);
    }
  };
  const paste = async () => {
    const text = (await navigator.clipboard.readText().catch(() => "")).trim();
    if (text) {
      setTo(text);
    }
  };
  const coinbase = async () => {
    setBusy(true);
    setSay("");
    const reply = await (await wallet())
      .call<{ url?: string }>({
        visitor: visitor(),
        step: "sell",
        pocket: (await (await wallet()).myPocket())?.address,
      })
      .catch(() => null);
    if (reply?.url) {
      window.location.href = reply.url;
      return;
    }
    setBusy(false);
    setSay("Coinbase isn't available right now. Try another way.");
  };
  const ready = isAddress(target);

  return (
    <section
      aria-label="Wallet"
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
      <h2>{app ? `Cash out to ${app}` : "Wallet"}</h2>
      {app ? (
        <form
          className={styles.out}
          onSubmit={(event) => {
            event.preventDefault();
            send();
          }}
        >
          {sold ? null : remembered && !editing ? (
            <button
              className={styles.short}
              onClick={() => setEditing(true)}
              type="button"
            >
              {short(remembered)} · Change
            </button>
          ) : (
            <>
              {WHERE[app] ? (
                <p className={styles.network}>{WHERE[app]}</p>
              ) : (
                <p className={styles.network}>
                  USDC · <strong>Polygon</strong>
                </p>
              )}
              {OPEN[app] ? (
                <a
                  className={styles.add}
                  href={OPEN[app]}
                  rel="noopener"
                  target="_blank"
                >
                  Open {app}
                </a>
              ) : null}
              {isAddress(to.trim()) ? (
                <button
                  className={styles.short}
                  onClick={() => setTo("")}
                  type="button"
                >
                  {short(to.trim())} · Change
                </button>
              ) : (
                <div className={styles.paste}>
                  <input
                    aria-label="Your USDC address on Polygon"
                    autoCapitalize="off"
                    autoComplete="off"
                    onChange={(event) => setTo(event.target.value)}
                    placeholder="Address"
                    spellCheck={false}
                    value={to}
                  />
                  <button onClick={paste} type="button">
                    Paste
                  </button>
                </div>
              )}
            </>
          )}
          <button
            className={styles.add}
            disabled={busy || !ready || amount > purse.total}
            type="submit"
          >
            {busy
              ? "One moment…"
              : `Cash out ${dollars(amount - CASH_OUT_FEE)}`}
          </button>
          <button
            className={styles.back}
            onClick={() => {
              setApp(null);
              setEditing(false);
              setSay("");
            }}
            type="button"
          >
            Back
          </button>
        </form>
      ) : (
        <>
          <dl className={styles.sums}>
            <div>
              <dt>Your money</dt>
              <dd>{dollars(purse.total)}</dd>
            </div>
            <div>
              <dt>Free to spend here</dt>
              <dd>{dollars(gift)}</dd>
            </div>
            {earned > 0 ? (
              <div>
                <dt>Earned from your pictures</dt>
                <dd>{dollars(earned)}</dd>
              </div>
            ) : null}
          </dl>
          <button className={styles.add} onClick={onAdd} type="button">
            Add money
          </button>
          {purse.total > CASH_OUT_FEE ? (
            <>
              <h3 className={styles.cashOut}>Cash out</h3>
              <div className={styles.ways}>
                {APPS.map((name) => (
                  <button
                    disabled={!can || busy}
                    key={name}
                    onClick={() =>
                      name === "Coinbase" ? coinbase() : setApp(name)
                    }
                    type="button"
                  >
                    {name}
                  </button>
                ))}
              </div>
              {can ? null : (
                <p className={styles.fine}>
                  From {dollars(CASH_OUT_MIN)}, counting free money.
                </p>
              )}
            </>
          ) : null}
        </>
      )}
      {say ? <p role="alert">{say}</p> : null}
    </section>
  );
}

/** 他赚到的第一笔：钱已经在他手机里那个地址上，刷一下脸就稳稳收进自己的钱包。 */
export function EarnedBar({
  money,
  visitor,
  onDone,
}: {
  money: Money;
  visitor: () => string;
  onDone: (say?: string) => void;
}) {
  const [busy, setBusy] = useState(false);
  const [ready] = useState(() =>
    wallet().then((kit) => kit.prepare(visitor()))
  );
  const amount = dollars(money.purse.waiting);
  return (
    <section aria-label={`You earned ${amount}`} className={styles.topup}>
      <button
        aria-label="Not now"
        className={styles.close}
        onClick={() => onDone()}
        type="button"
      >
        <X aria-hidden size={22} />
      </button>
      <h2>You earned {amount}</h2>
      <p>
        Someone downloaded your picture. Use {faceName()} to keep the money.
      </p>
      <button
        className={styles.add}
        disabled={busy}
        onClick={async () => {
          setBusy(true);
          try {
            const [kit, prepared] = [await wallet(), await ready];
            const face =
              prepared && (await kit.openWallet(visitor(), prepared));
            if (
              !(
                face &&
                (await kit.collect(visitor(), face, money.purse.waiting))
              )
            ) {
              throw new Error("not kept");
            }
            onDone(`${amount} is in your wallet.`);
          } catch {
            setBusy(false);
          }
        }}
        type="button"
      >
        Keep it
      </button>
    </section>
  );
}
