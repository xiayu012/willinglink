"use client";

// 举报一张公开的图：选个原因就行。见 lib/stream/moderate/README.md。
import { useState } from "react";
import { REASONS, type Reason } from "@/lib/stream/moderate/reasons";
import styles from "./scene.module.css";

export function ReportSheet({
  id,
  dmcaEmail,
  onReport,
  onClose,
}: {
  id: string;
  dmcaEmail: string | null;
  onReport: (reason: Reason) => Promise<void>;
  onClose: () => void;
}) {
  const [busy, setBusy] = useState(false);
  return (
    <section aria-label="Report this picture" className={styles.sheet}>
      <p className={styles.ask}>What's wrong with this picture?</p>
      <div className={styles.reasons}>
        {(Object.entries(REASONS) as [Reason, string][]).map(
          ([reason, label]) => (
            <button
              disabled={busy}
              key={reason}
              onClick={() => {
                // 私密图要填申请：法律要求留下姓名、联系方式和声明。
                if (reason === "intimate") {
                  window.location.assign(`/takedown?id=${id}`);
                  return;
                }
                setBusy(true);
                onReport(reason).finally(() => setBusy(false));
              }}
              type="button"
            >
              {label}
            </button>
          )
        )}
      </div>
      <div className={styles.foot}>
        <span>
          {dmcaEmail ? `Copyright owners can also write to ${dmcaEmail}.` : ""}
        </span>
        <button onClick={onClose} type="button">
          Cancel
        </button>
      </div>
    </section>
  );
}
