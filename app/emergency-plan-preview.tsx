"use client";

import { useEffect, useState } from "react";
import { boardLetter, boardSubject, type RepairFacts } from "@/lib/fretgone/emergency/board-letter";
import { usePrefill } from "./use-prefill";
import { DraftLinks } from "./webmail-links";
import styles from "./home.module.css";

// 首页浮层：自管董事会的紧急维修值班（2026-12-10，从马里兰 50 户自管公寓的 Reddit 案例提炼）。
// 董事会平时批一次供应商名单和单次上限（过半数董事 APPROVE 生效，任何董事回 OFF 随时关掉）；出事时业主一报修，
// 立刻拿到对应供应商的 24 小时电话，供应商同时收到派工邮件；董事只在超上限或供应商没确认时才介入。
const send = (step: string, ref: string) => {
  const data = JSON.stringify({ flow: "emergency_plan", step, ref });
  if (!navigator.sendBeacon?.("/api/fretgone/event", new Blob([data], { type: "application/json" }))) {
    fetch("/api/fretgone/event", { method: "POST", headers: { "content-type": "application/json" }, body: data, keepalive: true }).catch(() => {});
  }
};

// 2026-12-12 jimmy：填写框"看得眼睛疼"。照 IDR 的样子：就一封正常的信，直接在里面打字改，
// 董事的邮箱像 IDR 一样在自己的邮件程序里填。收信程序从大白话里读出修理公司和金额（readPlanLetter）。
// 聊天里他说过的小区名、修理公司、上限、本人姓名直接填进信里（2026-12-27）。

export function EmergencyPlanPreview() {
  // 编号在浏览器里生成（链接写在正文里，服务端生成会和浏览器对不上）。
  const [reference, setReference] = useState("");
  const [facts, setFacts] = useState<RepairFacts>({});
  // 他在框里改过字，就用他改的那份，后来带过来的值不覆盖。
  const [edited, setEdited] = useState<string | null>(null);
  useEffect(() => {
    setReference(Math.random().toString(36).slice(2, 10).padEnd(8, "0"));
  }, []);
  usePrefill("emergency-plan", (v) => setFacts({ community: v.hoaName || v.community, company: v.company, cap: v.cap, name: v.name }));
  const draft = edited ?? (reference ? boardLetter(facts, reference) : "");
  const subject = `${boardSubject(facts.community)} [FG-EP-${reference}]`;
  return (
    <div className={styles.idrFields}>
      <div className={styles.idrDraftWrap}>
        <textarea
          className={styles.idrDraft}
          aria-label="Editable email to your board"
          rows={12}
          value={draft}
          onChange={(event) => setEdited(event.target.value)}
        />
        <DraftLinks className={styles.idrOpenMail} to="" cc="contact@fretgone.com" subject={subject} body={draft} onOpen={() => send("draft_click", reference)} />
      </div>
      <p className={styles.freeUseNote}>For fire, a gas smell or an injury, call 911 first.</p>
    </div>
  );
}
