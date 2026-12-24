"use client";

// 进站先问一句是否满 18 岁（老板 2026-12-24：只收 18 岁以上，像成人站那样点一下进入，不查证件）。
// 点过一次记在这台浏览器里，之后不再问。没点之前整个页面盖住，不能刷、不能点。
import { useEffect, useState } from "react";
import styles from "./age-gate.module.css";

const KEY = "wl-adult";

export function AgeGate() {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    try {
      setOpen(localStorage.getItem(KEY) !== "1");
    } catch {
      setOpen(true);
    }
  }, []);
  useEffect(() => {
    document.documentElement.style.overflow = open ? "hidden" : "";
  }, [open]);
  if (!open) {
    return null;
  }
  return (
    <div
      aria-labelledby="age-title"
      aria-modal="true"
      className={styles.cover}
      role="dialog"
    >
      <div className={styles.card}>
        <h1 id="age-title">Adults only</h1>
        <p>
          WillingLink shows pictures made by AI. Some may be meant for adults.
          You must be 18 or older to enter.
        </p>
        <p className={styles.small}>
          By entering you confirm you are 18 or older and agree to the{" "}
          <a href="/picture-terms">Picture Terms</a> and{" "}
          <a href="/privacy">Privacy Policy</a>.
        </p>
        <button
          className={styles.enter}
          onClick={() => {
            try {
              localStorage.setItem(KEY, "1");
            } catch {
              // 存不下就只管这一次
            }
            setOpen(false);
          }}
          type="button"
        >
          I am 18 or older, enter
        </button>
        <a className={styles.leave} href="https://www.google.com">
          I am under 18, leave
        </a>
      </div>
    </div>
  );
}
