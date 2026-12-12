"use client";

import { useEffect, useState } from "react";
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
const letter = (reference: string) => [
  // 2026-12-12 jimmy 亲自口述的内容：推荐一个工具；董事不用待命；工具属于董事会，所以是 HOA 在叫人修公共区域。
  "Dear Board,",
  "",
  "I'd like to recommend a tool for emergency repairs. When something breaks, a homeowner reports it and the tool dispatches our repair company right away. No director has to be on call.",
  "",
  "It also keeps things clear. The tool belongs to the board, so when it sends for a repair, it's the HOA asking, for our common areas. Homeowners only need to call the tool to report it, and it notifies our repair company automatically.",
  "",
  // 2026-12-12 jimmy：业主不接收修理公司信息、也不指挥董事回复全部；董事收到我们的短链接后在表单里填。
  "Approve it and add our repair companies here:",
  `https://fretgone.com/board/plan/${reference}`,
  "",
  "Thank you,",
].join("\n");

export function EmergencyPlanPreview() {
  // 编号在浏览器里生成（链接写在正文里，服务端生成会和浏览器对不上）。
  const [reference, setReference] = useState("");
  const [draft, setDraft] = useState("");
  useEffect(() => {
    const r = Math.random().toString(36).slice(2, 10).padEnd(8, "0");
    setReference(r);
    setDraft(letter(r));
  }, []);
  const subject = `Emergency repair plan — our association [FG-EP-${reference}]`;
  return (
    <div className={styles.idrFields}>
      <p className={styles.freeUseNote}>Send it to your directors. When an owner reports an emergency, our AI texts and calls your repair company right away.</p>
      <div className={styles.idrDraftWrap}>
        <textarea
          className={styles.idrDraft}
          aria-label="Editable email to your board"
          rows={12}
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
        />
        <DraftLinks className={styles.idrOpenMail} to="" cc="contact@fretgone.com" subject={subject} body={draft} onOpen={() => send("draft_click", reference)} />
      </div>
      <p className={styles.freeUseNote}>For fire, a gas smell or an injury, call 911 first.</p>
    </div>
  );
}
