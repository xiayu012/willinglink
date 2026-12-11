"use client";

import { useEffect, useMemo, useState } from "react";
import { DraftLinks } from "./webmail-links";
import { FillIn, type Field } from "./fill-in";
import { DEFAULT_DEFINITION } from "@/workers/gmail/emergency-repair.mjs";
import styles from "./home.module.css";

// 首页浮层：自管董事会的紧急维修值班（2026-12-10，从马里兰 50 户自管公寓的 Reddit 案例提炼）。
// 董事会平时批一次供应商名单和单次上限（过半数 APPROVE 生效）；出事时业主一报修，
// 立刻拿到对应供应商的 24 小时电话，供应商同时收到派工邮件；董事只在超上限或供应商没确认时才介入。
const send = (step: string, ref: string) => {
  const data = JSON.stringify({ flow: "emergency_plan", step, ref });
  if (!navigator.sendBeacon?.("/api/fretgone/event", new Blob([data], { type: "application/json" }))) {
    fetch("/api/fretgone/event", { method: "POST", headers: { "content-type": "application/json" }, body: data, keepalive: true }).catch(() => {});
  }
};

// 2026-12-10 jimmy：业主才是有动力发起的人，信要像 IDR 一样直接写给董事会（抄送我们记票），不是写给我们。
// 2026-12-11 jimmy：要填的放进醒目的填写框；不填也能发——没填的行整行省掉（格式仍是收信程序认的 "标签: 值"）。
const FIELDS: Field[] = [
  { key: "community", label: "Community name" },
  { key: "plumber", label: "Plumber: name, 24-hour phone, email" },
  { key: "electrician", label: "Electrician: name, 24-hour phone, email" },
  { key: "locksmith", label: "Locksmith: name, 24-hour phone, email" },
  { key: "cap", label: "Spending limit per emergency ($)" },
  { key: "d1", label: "Director 1: name, email, phone" },
  { key: "d2", label: "Director 2: name, email, phone" },
  { key: "d3", label: "Director 3: name, email, phone" },
  { key: "me", label: "Your name and unit" },
];

function letter(v: Record<string, string>) {
  const vendors = [["Plumbing / water leak", v.plumber], ["Electrical", v.electrician], ["Locksmith", v.locksmith]].filter(([, x]) => x?.trim());
  const directors = [v.d1, v.d2, v.d3].filter((x) => x?.trim());
  return [
    "Dear board,",
    "",
    "We have no manager, so an emergency waits until one of us answers the phone.",
    "",
    "I propose we approve repair companies and a spending limit now.",
    "Then an owner's report goes straight to the right company.",
    "",
    "To adopt this plan, please reply APPROVE. Use Reply All.",
    "",
    ...(v.community?.trim() ? [`Community name: ${v.community.trim()}`] : []),
    ...(vendors.length ? ["Approved vendors (trade: name, 24-hour phone, email):", ...vendors.map(([t, x]) => `- ${t}: ${x.trim()}`)] : []),
    `Spending limit per emergency ($): ${v.cap?.trim() || "1000"}`,
    ...(directors.length ? ["Directors in call order (name, email, phone), one per line:", ...directors.map((x) => `- ${x.trim()}`)] : []),
    `What counts as an emergency: ${DEFAULT_DEFINITION}`,
    "",
    "Thank you,",
    ...(v.me?.trim() ? [v.me.trim()] : []),
  ].join("\n").replace(/\n+$/, "");
}

export function EmergencyPlanPreview() {
  const [values, setValues] = useState<Record<string, string>>({ cap: "1000" });
  const [draft, setDraft] = useState(letter({ cap: "1000" }));
  useEffect(() => setDraft(letter(values)), [values]);
  const [reference] = useState(() => Math.random().toString(36).slice(2, 10));
  const community = /Community name:[ \t]*(.+)/.exec(draft)?.[1]?.trim().slice(0, 80) || "our association";
  const subject = useMemo(() => `Emergency repair plan — ${community} [FG-EP-${reference}]`, [community, reference]);
  // 收件人 = 草稿里董事那几行的邮箱，跟着业主填写自动更新。
  const directorEmails = useMemo(() => {
    const block = draft.split(/Directors in call order[^\n]*\n/i)[1]?.split(/\n\s*\n|What counts/i)[0] ?? "";
    return [...new Set(block.match(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g) ?? [])].join(",");
  }, [draft]);
  return (
    <div className={styles.idrFields}>
      <ol className={styles.processList}>
        <li>
          <h3>Send this plan to your board</h3>
          <p>Directors approve repair companies and a spending limit once.</p>
        </li>
        <li>
          <h3>An owner reports an emergency</h3>
          <p>Our AI texts and calls the approved company right away.</p>
        </li>
        <li>
          <h3>A director steps in only if needed</h3>
          <p>For example, if the plumber can&apos;t come.</p>
        </li>
      </ol>
      <FillIn fields={FIELDS} values={values} onChange={(k, v) => setValues((x) => ({ ...x, [k]: v }))} />
      <div className={styles.idrDraftWrap}>
        <textarea
          className={styles.idrDraft}
          aria-label="Editable email to your board"
          rows={12}
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
        />
        <DraftLinks className={styles.idrOpenMail} to={directorEmails} cc="contact@fretgone.com" subject={subject} body={draft} onOpen={() => send("draft_click", reference)} />
      </div>
      <p className={styles.freeUseNote}>For fire, a gas smell or an injury, call 911 first.</p>
    </div>
  );
}
