"use client";

import { useState } from "react";
import { answerFacts } from "@/lib/fretgone/features/defs/answer-lawsuit";
import type { Answers } from "@/lib/fretgone/features/types";
import { FAMILY_LANGS, familyPage, familyText } from "@/workers/gmail/answer-family.mjs";
import { answerDeadline, answerStartMail, filePart } from "@/workers/gmail/answer-lawsuit.mjs";
import { fineToday } from "@/workers/gmail/fine-dispute.mjs";
import styles from "./home.module.css";
import { DraftLinks } from "./webmail-links";

type Lang = keyof typeof FAMILY_LANGS;
const button = { position: "static", minHeight: 44, border: 0 } as const;

function printText(title: string, text: string, lang: string) {
  const w = window.open("", "_blank");
  if (!w) return;
  w.document.title = title;
  w.document.documentElement.lang = lang;
  const pre = w.document.createElement("pre");
  pre.style.cssText = "white-space:pre-wrap;font:12pt/1.6 Georgia,'Noto Serif SC',serif;margin:1in";
  pre.textContent = text;
  w.document.body.appendChild(pre);
  w.print();
}

/* 答辩材料下面的三件事（2026-12-23）：只打印要递交的那几页；给不懂英语的家人看的对照说明；期限到之前写信提醒。
   提醒邮件由本人点发送，里面只有日期。draft 是用户可能改过的整套文字，打印以它为准。 */
export function AnswerLawsuit({ answers, draft, zh = false }: { answers: Answers; draft: string; zh?: boolean }) {
  const [lang, setLang] = useState<Lang | null>(zh ? "zh" : null);
  const [ref] = useState(() => Math.random().toString(36).slice(2, 10).padEnd(8, "0"));
  const facts = answerFacts(answers);
  const paper = filePart(draft);
  const today = fineToday();
  const d = answerDeadline(facts, today);
  const remind = d.due && "fileBy" in d && d.fileBy >= today ? answerStartMail(ref, d.fileBy) : null;
  const page = lang ? familyPage(lang, facts, today) : null;
  return (
    <div className={styles.recordsNote}>
      {paper && (
        <>
          <p>{zh ? "交给法院的只有第 2 部分。空着的横线用笔填，被告每个人自己签字。" : "Only Part 2 goes to the court. Fill the blank lines by hand. Everyone being sued signs."}</p>
          <button type="button" className={styles.idrOpenMail} style={button} onClick={() => printText("Answer", paper, "en")}>{zh ? "打印答辩状" : "Print the answer"}</button>
        </>
      )}
      <p><strong>{zh ? "给不懂英语的家人看" : "For family who do not read English"}</strong></p>
      <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
        {(Object.keys(FAMILY_LANGS) as Lang[]).map((l) => (
          <button key={l} type="button" lang={l} aria-pressed={lang === l} onClick={() => setLang(lang === l ? null : l)} style={{ minHeight: 44, padding: "0 18px", borderRadius: 22, border: "1px solid currentColor", background: lang === l ? "#111" : "transparent", color: lang === l ? "#fff" : "inherit", font: "inherit", cursor: "pointer" }}>{FAMILY_LANGS[l]}</button>
        ))}
      </div>
      {page && lang && (
        <>
          <p lang={lang}>{page.note}</p>
          {page.sections.map((s) => (
            <section key={s.head2}>
              <p lang={lang}><strong>{s.head}</strong></p>
              <ul style={{ margin: 0, paddingLeft: 20, display: "grid", gap: 10 }}>
                {s.rows.map(([a, b]) => (
                  <li key={b} style={{ overflowWrap: "anywhere" }}><span lang={lang}>{a}</span><br /><span lang="en" style={{ opacity: 0.7, fontSize: "0.9em" }}>{b}</span></li>
                ))}
              </ul>
            </section>
          ))}
          <button type="button" className={styles.idrOpenMail} style={button} onClick={() => printText(page.title, familyText(page), lang)}>{lang === "zh" ? "打印这一页" : "Imprimir esta hoja"}</button>
        </>
      )}
      {remind && d.due && "fileBy" in d && (
        <>
          <p><strong>{zh ? "期限我们替你盯着" : "We watch the deadline for you"}</strong></p>
          <p>{zh ? "把这封邮件发给我们，最后一天之前我们会写信提醒你。里面只有日期。" : "Send us this email and we write to you before the last day. It holds only the date."}</p>
          <DraftLinks zh={zh} className={styles.idrOpenMail} to="contact@fretgone.com" subject={remind.subject} body={remind.body} />
        </>
      )}
    </div>
  );
}
