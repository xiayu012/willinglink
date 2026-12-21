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
  const { purse, gift, earned } = money;
  const send = async () => {
    setBusy(true);
    setSay("");
    try {
      const kit = await wallet();
      const ready = await kit.prepare(visitor());
      const face = ready && (await kit.openWallet(visitor(), ready));
      if (!face) {
        throw new Error("no wallet");
      }
      if (purse.waiting > 0) {
        await kit.collect(visitor(), face, purse.waiting);
      }
      if (
        !(await kit.sendOut(visitor(), face, to.trim() as `0x${string}`, purse.total))
      ) {
        throw new Error("not sent");
      }
      setTo("");
      setSay(`${dollars(purse.total)} sent.`);
      onChanged();
    } catch {
      setSay("That didn't go through. Your money hasn't moved.");
    } finally {
      setBusy(false);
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
      <h2>Wallet</h2>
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
        <form
          className={styles.out}
          onSubmit={(event) => {
            event.preventDefault();
            send();
          }}
        >
          <label htmlFor="wallet-to">
            Send {dollars(purse.total)} to another wallet
          </label>
          <input
            autoCapitalize="off"
            autoComplete="off"
            id="wallet-to"
            onChange={(event) => setTo(event.target.value)}
            placeholder="USDC address on Polygon"
            spellCheck={false}
            value={to}
          />
          <p className={styles.fine}>
            Cash App can give you one. Check it: money sent to a wrong address
            can't come back.
          </p>
          <button
            className={styles.add}
            disabled={busy || !isAddress(to.trim())}
            type="submit"
          >
            {busy ? "One moment…" : "Send"}
          </button>
        </form>
      ) : null}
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
      <p>Someone downloaded your picture. Use {faceName()} to keep the money.</p>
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
