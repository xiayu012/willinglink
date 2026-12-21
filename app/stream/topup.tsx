"use client";

// 不够了，当场弹出来的充值（老板 2026-12-21：“等到要花钱的时候，就瞬间弹出来充值的页面”）。
import { X } from "lucide-react";
import { useState } from "react";
import { dollars } from "@/lib/stream/credit/prices";
import styles from "./credit.module.css";

/**
 * 空位：充值和他自己的钱包还没接，接的人只改这一个函数。
 * 充好了返回 true，外面会接着做他刚才要做的事。接上以前这一页不能上线。
 */
async function startTopUp(): Promise<boolean> {
  return false;
}

export function TopUp({
  left,
  need,
  onAdded,
  onClose,
}: {
  left: number;
  need: number;
  onAdded: () => void;
  onClose: () => void;
}) {
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  return (
    <section
      aria-label="Add money"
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
      <h2>Add money to keep going</h2>
      <p>
        This costs {dollars(need)}. You have {dollars(left)}.
      </p>
      <button
        className={styles.add}
        disabled={busy}
        onClick={async () => {
          setBusy(true);
          setFailed(false);
          const added = await startTopUp().catch(() => false);
          setBusy(false);
          if (added) {
            onAdded();
          } else {
            setFailed(true);
          }
        }}
        type="button"
      >
        Add money
      </button>
      {failed ? (
        <p role="alert">That didn't go through. You weren't charged.</p>
      ) : null}
    </section>
  );
}
