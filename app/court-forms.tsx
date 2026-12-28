"use client";

import { useEffect, useState } from "react";
import type { CourtForm } from "@/lib/fretgone/features/types";
import styles from "./home.module.css";
import { DraftLinks, noteFiling } from "./webmail-links";
import { blankName } from "@/lib/fretgone/brain/hands/fact-names";
import { markOpen } from "@/workers/gmail/form-marks.mjs";

// 法院官方表格：在用户自己的浏览器里填好（2026-12-22 jimmy：“尽量包办一切”，不只教他）。
// 用 pdf.js 往原件里写，不改版面；填的内容（住址、受害经过）不上传。pdf.js 放在 public/vendor，点了才下载。
type Annotation = { subtype?: string; fieldName?: string; id: string; rect: number[] };
type PdfDoc = { numPages: number; getPage: (n: number) => Promise<{ getAnnotations: () => Promise<Annotation[]> }>; annotationStorage: { setValue: (id: string, v: { value: string | boolean }) => void }; saveDocument: () => Promise<Uint8Array<ArrayBuffer>> };
type PdfJs = { GlobalWorkerOptions: { workerSrc: string }; getDocument: (o: object) => { promise: Promise<PdfDoc>; destroy: () => Promise<void> } };

// idrOpenMail 本来钉在信框右下角；这里要排在文字中间，不然会盖住别的内容（2026-12-22 上线后截图发现）。
export const INFLOW: React.CSSProperties = { position: "static", minHeight: 44, width: "100%", justifyContent: "center", border: 0 };

/** 表上写不下时要附的陈述：单独打印，不带给用户自己看的对照页。 */
function printStatement(text: string) {
  const w = window.open("", "_blank");
  if (!w) return;
  w.document.title = "Statement";
  const p = w.document.createElement("p");
  p.style.cssText = "font:12pt/1.5 serif;white-space:pre-wrap;margin:0";
  p.textContent = text;
  w.document.body.appendChild(p);
  w.print();
}

async function fill(lib: PdfJs, f: CourtForm) {
  // 加州的表直接写文件名，别处的带上文件夹。
  const res = await fetch(`/forms/${f.file.includes("/") ? f.file : `ca/${f.file}`}`);
  if (!res.ok) throw new Error(`Form not available: ${f.file}`);
  const task = lib.getDocument({ data: new Uint8Array(await res.arrayBuffer()), standardFontDataUrl: "/vendor/pdfjs/standard_fonts/", isEvalSupported: false, verbosity: 0 });
  try {
    const doc = await task.promise;
    // 有的表同一格出现好几次（每页页头的名字），每一处都要写，不然只有最后一处有字。
    const ids = new Map<string, string[]>(), open = new Set(f.open), spots: { page: number; rect: number[] }[] = [];
    for (let i = 1; i <= doc.numPages; i++) for (const a of await (await doc.getPage(i)).getAnnotations()) {
      if (a.subtype !== "Widget" || !a.fieldName) continue;
      ids.set(a.fieldName, [...(ids.get(a.fieldName) ?? []), a.id]);
      if (open.has(a.fieldName)) spots.push({ page: i - 1, rect: a.rect });
    }
    for (const [name, value] of Object.entries(f.values)) {
      const all = ids.get(name);
      if (!all) throw new Error(`Form field not found: ${name}`);
      for (const id of all) doc.annotationStorage.setValue(id, { value });
    }
    // 还空着的格子涂黄；补上再生成就没有了。
    markOpen(doc, spots);
    return URL.createObjectURL(new Blob([await doc.saveDocument()], { type: "application/pdf" }));
  } finally {
    await task.destroy();
  }
}

/** 法院给了开庭日期：发一封信给我们，后面一直提醒。urgent = 请法院暂停协会工程的那种（编号以 stop 开头，提醒的话不同）。 */
export function CourtDateFollow({ zh = false, urgent = false }: { zh?: boolean; urgent?: boolean }) {
  const [day, setDay] = useState("");
  const [caseRef] = useState(() => `${urgent ? "stop" : ""}${Math.random().toString(36).slice(2, 10).padEnd(8, "0")}`);
  const dayText = day ? new Date(`${day}T12:00:00Z`).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric", timeZone: "UTC" }) : "";
  return (
    <details>
      <summary style={{ minHeight: 44, display: "flex", alignItems: "center", cursor: "pointer" }}>{zh ? "法院给了开庭日期？后面我们一直提醒你" : "Got a court date? We follow it with you to the end"}</summary>
      <p>
        {urgent
          ? zh
            ? "填上日期，把这封邮件发给我们。我们会提醒你：文件要送到谁手里、担保金、开庭带什么、命令哪天到期。邮件里不要写案情，我们只要日期。"
            : "Pick the date and send us this email. We write to you about who must get the papers, the deposit, what to bring, and before the order runs out. Do not write about the case; we only need the date."
          : zh
          ? "填上日期，把这封邮件发给我们。我们会提醒你：哪天前要把文件送到对方手里、没送到怎么办、开庭带什么、拿到命令后做什么、什么时候可以续期。邮件里不要写发生了什么，我们只要日期。"
          : "Pick the date and send us this email. We write to you before each deadline: when the papers must be handed over, what to do if they could not be, what to bring, what to do once you have the order, and when you can renew it. Do not write what happened; we only need the date."}
      </p>
      <label>
        <span>{zh ? "开庭日期" : "Court date"}</span>
        <input type="date" value={day} onChange={(e) => setDay(e.target.value)} />
      </label>
      {day && <DraftLinks zh={zh} onOpen={() => noteFiling(caseRef, zh)} className={styles.idrOpenMail} to="contact@fretgone.com" subject={`Court date [FG-CD-${caseRef}]`} body={`DATE ${dayText}`} />}
    </details>
  );
}

export function CourtForms({ forms, blanks: given, filing, zh = false, onFill, onRest }: { forms: CourtForm[]; blanks: string[]; /** 打开能接着填的那一页。 */ onRest?: (page: NonNullable<CourtForm["page"]>, from: HTMLElement) => void; filing?: { href: string; title: string; text: string } | null; zh?: boolean; onFill?: () => void }) {
  const key = JSON.stringify(forms), blanks = [...given, ...forms.flatMap((f) => f.left ?? []).map((k) => blankName(k, zh))], page = forms.find((f) => f.page)?.page;
  const [made, setMade] = useState<{ key: string; urls: string[] } | null>(null);
  const [state, setState] = useState<"" | "busy" | "failed">("");
  useEffect(() => () => made?.urls.forEach((u) => URL.revokeObjectURL(u)), [made]);
  if (!forms.length) return null;
  const ready = made?.key === key ? made.urls : null; // 答案改了，旧的表就不再给他
  const run = async () => {
    setState("busy");
    onFill?.();
    try {
      const src = "/vendor/pdfjs/pdf.min.mjs";
      const lib = (await import(/* webpackIgnore: true */ /* turbopackIgnore: true */ src)) as PdfJs;
      lib.GlobalWorkerOptions.workerSrc = "/vendor/pdfjs/pdf.worker.min.mjs";
      const urls: string[] = [];
      for (const f of forms) urls.push(await fill(lib, f));
      setMade({ key, urls });
      setState("");
    } catch {
      setState("failed");
    }
  };
  return (
    <div className={styles.recordsNote}>
      <p>
        {zh
          ? "您说过的内容，我们写进法院的正式表格。没说过的先空着；签名、日期和宣誓的地方我们不填。看一遍，改掉不对的，补齐，再签名、交给法院。填写只在您这台设备上进行，表格不会传给我们。"
          : "We write what you told us into the court's own forms. What you have not said stays blank, and we never sign, date or swear for you. Read them, correct anything that is not exactly right, fill the blanks, then sign and file. This happens on your device; the forms are not sent to us."}
      </p>
      {blanks.length > 0 && (
        <div style={{ borderLeft: "4px solid #e0b400", paddingLeft: 12, margin: "0 0 12px" }}>
          <strong>{zh ? `还没填完：空着 ${blanks.length} 处${forms.some((f) => f.open?.length) ? "，表上涂黄" : ""}` : `Not finished: ${blanks.length} ${blanks.length === 1 ? "blank" : "blanks"} left${forms.some((f) => f.open?.length) ? ", marked yellow on the forms" : ""}`}</strong>
          <ul style={{ paddingLeft: 20, margin: "4px 0" }}>{blanks.map((b) => <li key={b}>{b}</li>)}</ul>
          {page && onRest && <button type="button" className={styles.idrOpenMail} style={INFLOW} onClick={(e) => onRest(page, e.currentTarget)}>{zh ? "在这里补上" : "Fill in the blanks here"}</button>}
        </div>
      )}
      {ready ? (
        <ul style={{ listStyle: "none", padding: 0, margin: 0 }}>
          {forms.map((f, i) => (
            <li key={f.name}>
              <a href={ready[i]} download={f.name} style={{ minHeight: 44, display: "flex", alignItems: "center", textDecoration: "underline" }}>{f.title}</a>
              {f.todo && <p style={{ margin: "0 0 12px" }}>{f.todo}</p>}
              {f.attach && <button type="button" className={styles.idrOpenMail} style={INFLOW} onClick={() => printStatement(f.attach ?? "")}>{zh ? "打印要附上的陈述" : "Print the statement to attach"}</button>}
            </li>
          ))}
        </ul>
      ) : (
        <button type="button" className={styles.idrOpenMail} style={INFLOW} disabled={state === "busy"} onClick={run}>
          {state === "busy" ? (zh ? "正在填表" : "Filling in the forms") : zh ? "把我说过的写进法院表格" : "Put what I said into the court forms"}
        </button>
      )}
      {ready && filing && (
        <div>
          <a href={filing.href} target="_blank" rel="noreferrer" className={styles.idrOpenMail} style={INFLOW}>{filing.title}</a>
          <p>{filing.text}</p>
        </div>
      )}
      {state === "failed" && <p role="alert">{zh ? "表格没填成，请再点一次。" : "The forms could not be filled in. Please try again."}</p>}
      {/* 开庭提醒里写的是加州的期限和表格，别的州先不给。 */}
      {!forms.some((f) => f.file.startsWith("harassment/")) && <CourtDateFollow zh={zh} />}
    </div>
  );
}
