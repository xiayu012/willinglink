"use client";

import type { Answers } from "@/lib/fretgone/features/types";
import { turnoverElection } from "@/workers/gmail/developer-turnover.mjs";
import { INFLOW } from "./court-forms";
import styles from "./home.module.css";

// 开发商移交信下面的“凑票”（2026-12-23）：到了法定节点，光要求开会还不够，业主得有人参选、到会的户数要够。
// 不另做流程，把填好的带到现成的“赢下董事会选举”（special-meeting-preview.tsx 的 election 模式）。没到节点不出现。
export function OwnerSeatsStart({ answers, zh = false }: { answers: Answers; zh?: boolean }) {
  const values = turnoverElection(answers);
  if (!values) return null;
  return (
    <div className={styles.recordsNote}>
      <p><strong>{zh ? "再把席位选下来" : "Then win the seats"}</strong></p>
      <p>
        {zh
          ? "邻居在同一个页面上说来不来开会、签不签委托书，想参选的也在上面报名。我们按户计数，对照要够的户数，催还没答的。"
          : "Neighbors say on one page whether they will come or sign a proxy, and anyone can sign up to run. We count homes against the number you need and remind the rest."}
      </p>
      <a
        href="/#special-meeting-preview"
        className={styles.idrOpenMail}
        style={INFLOW}
        onClick={() => {
          try {
            sessionStorage.setItem("fg-prefill:special-meeting", JSON.stringify(values));
          } catch {}
          window.dispatchEvent(new CustomEvent("fg-prefill", { detail: { feature: "special-meeting", values } }));
        }}
      >
        {zh ? "凑票、找候选人" : "Gather votes and candidates"}
      </a>
    </div>
  );
}
