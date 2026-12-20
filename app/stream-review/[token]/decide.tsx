"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export function Decide({
  id,
  token,
  hidden,
  settled,
}: {
  id: string;
  token: string;
  hidden: boolean;
  /** 已经决定过、不用再看的，是哪个决定 */
  settled: "restored" | "removed" | null;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState("");
  const send = async (next: "restored" | "removed") => {
    setBusy(true);
    setProblem("");
    const res = await fetch("/api/stream/review", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ token, id, decision: next }),
    }).catch(() => null);
    setBusy(false);
    if (res?.ok) {
      router.refresh();
    } else {
      setProblem("没成功，请再点一次。");
    }
  };
  const style = "min-h-11 rounded-full border px-5 disabled:opacity-50";
  return (
    <div className="flex items-center gap-3">
      {settled === "restored" ? null : (
        <button
          className={style}
          disabled={busy}
          onClick={() => send("restored")}
          type="button"
        >
          {hidden ? "放回" : "没问题，留着"}
        </button>
      )}
      {settled === "removed" ? null : (
        <button
          className={style}
          disabled={busy}
          onClick={() => send("removed")}
          type="button"
        >
          删除
        </button>
      )}
      <span role="status">{busy ? "处理中…" : problem}</span>
    </div>
  );
}

/** 一份私密图申请处理完了。 */
export function Close({ code, token }: { code: string; token: string }) {
  const router = useRouter();
  const [state, setState] = useState<"" | "busy" | "failed">("");
  return (
    <button
      className="mt-2 min-h-11 rounded-full border px-5 disabled:opacity-50"
      disabled={state === "busy"}
      onClick={async () => {
        setState("busy");
        const res = await fetch("/api/stream/review", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ token, close: code }),
        }).catch(() => null);
        setState(res?.ok ? "" : "failed");
        if (res?.ok) {
          router.refresh();
        }
      }}
      type="button"
    >
      {state === "failed" ? "没成功，再点一次" : "处理完了"}
    </button>
  );
}
