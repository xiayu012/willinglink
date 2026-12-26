"use client";

// 进站先点一下“我满 18 岁”（jimmy 2026-12-24）。只是自己声明，不查证件，也不分州。
// 半透明浮层，后面的画面模糊着透出来（jimmy 2026-12-25）。
// 记在 cookie 里，服务器看得到：点过的人不会先闪一下这一页。

import { useState } from "react";
import { AGE_COOKIE } from "./age";

export function AgeGate() {
  const [passed, setPassed] = useState(false);
  if (passed) {
    return null;
  }
  return (
    <div
      aria-labelledby="age-gate-title"
      aria-modal="true"
      className="fixed inset-0 z-[100] flex flex-col items-center justify-center gap-4 bg-black/55 px-6 text-center text-white backdrop-blur-2xl"
      role="dialog"
    >
      <h1 className="font-semibold text-2xl" id="age-gate-title">
        Adults only
      </h1>
      <p className="max-w-sm text-white/70">
        You must be 18 or older to use this site. Pictures here are made with
        AI.
      </p>
      <button
        className="w-full max-w-xs rounded-full bg-white px-6 py-3 font-semibold text-black"
        onClick={() => {
          document.cookie = `${AGE_COOKIE}=1; max-age=31536000; path=/; samesite=lax; secure`;
          setPassed(true);
        }}
        type="button"
      >
        I am 18 or older. Enter
      </button>
      <a className="py-2 text-white/70 underline" href="https://www.google.com">
        Leave
      </a>
      <p className="text-sm text-white/50">
        By entering you agree to the{" "}
        <a className="underline" href="/picture-terms">
          Terms
        </a>{" "}
        and{" "}
        <a className="underline" href="/privacy">
          Privacy Policy
        </a>
        .
      </p>
    </div>
  );
}
