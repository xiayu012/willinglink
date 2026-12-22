"use client";

// 三条杠里的 Wallet：还剩多少、赚了多少、充值、把钱转到自己别处的钱包。
import { X } from "lucide-react";
import { useState } from "react";
import { isAddress } from "viem";
import { dollars } from "@/lib/stream/credit/prices";
import { type Money, wallet } from "./credit";
import styles from "./credit.module.css";
import { faceName } from "./keep";

/** 再少就不值得转：跟服务器的 LEAST_OUT 一样 */
const LEAST_OUT = 10;

// 提现（老板 2026-12-22）：换成美元交给别家按美国法律办，身份也是他们认证。我们只把 USDC 转过去。
// 这几家都收 Polygon 上的 USDC（2026-12-22 查过）；Cash App 收到直接变美元。
const APPS = ["Cash App", "Coinbase", "Robinhood", "Other wallet"] as const;
type App = (typeof APPS)[number];
const OPEN: Partial<Record<App, string>> = {
  "Cash App": "https://cash.app/launch",
  Coinbase: "https://www.coinbase.com/",
  Robinhood: "https://robinhood.com/",
};
const HOW: Record<App, string> = {
  "Cash App":
    "In Cash App: Deposit USDC, pick Polygon, copy the address. It arrives as dollars.",
  Coinbase:
    "In Coinbase: Receive, pick USDC on Polygon, copy the address. Then sell it for dollars.",
  Robinhood:
    "In Robinhood: open USDC, Receive, pick Polygon, copy the address. Then sell it for dollars.",
  "Other wallet": "Any wallet that takes USDC on Polygon.",
};

export function WalletSheet({
  money,
  visitor,
  onAdd,
  onChanged,
  onClose,
}: {
  money: Money;
  visitor: () => string;
  onAdd: () => void;
  onChanged: () => void;
  onClose: () => void;
}) {
  const [to, setTo] = useState("");
  const [busy, setBusy] = useState(false);
  const [say, setSay] = useState("");
  const [app, setApp] = useState<App | null>(null);
  const { purse, gift, earned, face: hasFace } = money;
  const send = async () => {
    setBusy(true);
    setSay("");
    try {
      const kit = await wallet();
      const out = to.trim() as `0x${string}`;
      if (hasFace) {
        const ready = await kit.prepare(visitor());
        const face = ready && (await kit.openWallet(visitor(), ready));
        if (!face) {
          throw new Error("no wallet");
        }
        if (purse.waiting > 0) {
          await kit.collect(visitor(), face, purse.waiting);
        }
        if (!(await kit.sendOut(visitor(), face, out, purse.total))) {
          throw new Error("not sent");
        }
      } else if (!(await kit.sendOutPocket(visitor(), out, purse.total))) {
        // 简易钱包：钱就在这台浏览器的小钥匙钱包里，不用刷脸
        throw new Error("not sent");
      }
      setTo("");
      setApp(null);
      setSay(
        app && app !== "Other wallet"
          ? `${dollars(purse.total)} sent to ${app}.`
          : `${dollars(purse.total)} sent.`
      );
      onChanged();
    } catch {
      setSay("That didn't go through. Your money hasn't moved.");
    } finally {
      setBusy(false);
    }
  };
  const paste = async () => {
    const text = await navigator.clipboard.readText().catch(() => "");
    if (text.trim()) {
      setTo(text.trim());
    }
  };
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
          <p className={styles.network}>
            USDC · <strong>Polygon</strong>
          </p>
          <p className={styles.how}>{HOW[app]}</p>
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
          <div className={styles.paste}>
            <input
              aria-label="Your USDC address on Polygon"
              autoCapitalize="off"
              autoComplete="off"
              onChange={(event) => setTo(event.target.value)}
              placeholder="Paste your address"
              spellCheck={false}
              value={to}
            />
            <button onClick={paste} type="button">
              Paste
            </button>
          </div>
          <button
            className={styles.add}
            disabled={busy || !isAddress(to.trim())}
            type="submit"
          >
            {busy ? "One moment…" : `Cash out ${dollars(purse.total)}`}
          </button>
          <button
            className={styles.back}
            onClick={() => {
              setApp(null);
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
          {purse.total >= LEAST_OUT ? (
            <>
              <h3 className={styles.cashOut}>Cash out</h3>
              <div className={styles.ways}>
                {APPS.map((name) => (
                  <button key={name} onClick={() => setApp(name)} type="button">
                    {name}
                  </button>
                ))}
              </div>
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
