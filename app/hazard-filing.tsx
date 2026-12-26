"use client";

import { useState } from "react";
import type { Answers } from "@/lib/fretgone/features/types";
import { byEmail, hazardFiledMail, hazardRoute, noMoldRule } from "@/workers/gmail/report-hazard.mjs";
import styles from "./home.module.css";
import { DraftLinks, noteFiling } from "./webmail-links";

const text = (a: Answers, k: string) => (typeof a[k] === "string" ? (a[k] as string) : "");
const button = { position: "static", minHeight: 44, border: 0 } as const;
const link = { display: "flex", alignItems: "center", minHeight: 44, textDecoration: "underline", fontWeight: 600 } as const;
const tel = (n: string) => `tel:${n.replace(/[^\d+]/g, "")}`;

// 举报下面的一块（2026-12-23）：收举报的是哪个部门、怎么交。收邮件的部门，上面的发信按钮已经填好地址，这里只给电话和表格；
// 只收表格或电话的，给复制按钮和入口，交完告诉我们日期，由我们盯答复。发给我们的那封只有日期、地点和编号，不带举报内容。
export function HazardFiling({ answers, report, zh = false }: { answers: Answers; report: string; zh?: boolean }) {
  const [ref] = useState(() => Math.random().toString(36).slice(2, 10).padEnd(8, "0"));
  const [day, setDay] = useState("");
  const [number, setNumber] = useState("");
  const [copied, setCopied] = useState(false);
  const p = Object.fromEntries(["state", "kind", "place"].map((k) => [k, text(answers, k)])) as { state: string; kind: string; place: string };
  if (!p.state || !p.kind || noMoldRule(p)) return null;
  const route = hazardRoute(p);
  const { office } = route;
  const mails = byEmail(p);
  const dayText = day ? new Date(`${day}T12:00:00Z`).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric", timeZone: "UTC" }) : "";
  const filed = hazardFiledMail(ref, p, dayText, number);
  const copy = () => navigator.clipboard?.writeText(report).then(() => setCopied(true)).catch(() => {});
  return (
    <div className={styles.recordsNote}>
      <p><strong>{zh ? `交给：${office.name}` : `Goes to: ${office.name}`}</strong></p>
      {route.local && (
        <>
          <p>{zh ? "这类事归当地管。找到官方页面上的邮箱，填到上面的收件人；也可以直接打电话。" : "Your city or county handles this one. Find the email on its official page and put it in the box above, or call."}</p>
          <a href={office.url} target="_blank" rel="noopener noreferrer" style={link}>{zh ? "查当地部门" : "Find your local office"}</a>
          {route.above && <p>{zh ? "当地没有，或者不管：" : "No local office, or it does not act: "}{route.above.name}{route.above.tel && <>, <a href={tel(route.above.tel)}>{route.above.tel}</a></>}</p>}
        </>
      )}
      {!route.local && mails && !office.email && <p>{zh ? "先联系它，要一个举报编号，再问这份举报发到哪个邮箱，填到上面的收件人。" : "Contact it first. Ask for a report number and the email address for this report, and put that address in the box above."}</p>}
      {!mails && <button type="button" className={styles.idrOpenMail} style={button} onClick={copy}>{copied ? (zh ? "已复制" : "Copied") : zh ? "复制举报内容" : "Copy the report"}</button>}
      {!route.local && <a href={office.url} target="_blank" rel="noopener noreferrer" style={link}>{office.form ? (zh ? "打开它的网上举报表" : "Open its online report form") : zh ? "打开它的网站" : "Open its website"}</a>}
      {office.tel && <p>{zh ? "电话：" : "Phone: "}<a href={tel(office.tel)}>{office.tel}</a></p>}
      {office.urgent && office.urgent !== office.tel && <p>{zh ? "紧急或下班后：" : "Urgent or after hours: "}<a href={tel(office.urgent)}>{office.urgent}</a></p>}
      {office.tip && <p>{office.tip}</p>}
      {office.anon && <p>{zh ? "这个部门接受不留名的举报：用它的表格或电话，把上面的名字删掉。" : "It takes reports without a name. Use its form or phone, and leave your name off."}</p>}
      {!mails && (
        <>
          <p><strong>{zh ? "答复我们替你盯着" : "We watch for the answer"}</strong></p>
          <p>{zh ? "交完以后填上日期，把邮件发给我们。到期没人理，我们给你催问信和上一级的入口。" : "Once it is filed, enter the date and send us this email. If nobody answers, we send you the follow-up letter and the next office up."}</p>
          <label>
            <span>{zh ? "哪天交的" : "Day you filed it"}</span>
            <input type="date" value={day} onChange={(e) => setDay(e.target.value)} />
          </label>
          <label>
            <span>{zh ? "举报编号（有的话）" : "Report number, if you have it"}</span>
            <input type="text" value={number} onChange={(e) => setNumber(e.target.value)} />
          </label>
          {day && <DraftLinks zh={zh} onOpen={() => noteFiling(ref, zh)} className={styles.idrOpenMail} to="contact@fretgone.com" subject={filed.subject} body={filed.body} />}
        </>
      )}
    </div>
  );
}
