"use client";

import { useEffect, useState } from "react";
import type { CourtForm } from "@/lib/fretgone/features/types";
import styles from "./home.module.css";

// 法院官方表格：在用户自己的浏览器里填好（2026-12-22 jimmy：“尽量包办一切”，不只教他）。
// 用 pdf.js 往原件里写，不改版面；填的内容（住址、受害经过）不上传。pdf.js 放在 public/vendor，点了才下载。
type Annotation = { subtype?: string; fieldName?: string; id: string };
type PdfDoc = { numPages: number; getPage: (n: number) => Promise<{ getAnnotations: () => Promise<Annotation[]> }>; annotationStorage: { setValue: (id: string, v: { value: string | boolean }) => void }; saveDocument: () => Promise<Uint8Array<ArrayBuffer>> };
type PdfJs = { GlobalWorkerOptions: { workerSrc: string }; getDocument: (o: object) => { promise: Promise<PdfDoc>; destroy: () => Promise<void> } };

async function fill(lib: PdfJs, f: CourtForm) {
  const res = await fetch(`/forms/ca/${f.file}`);
  if (!res.ok) throw new Error(`Form not available: ${f.file}`);
  const task = lib.getDocument({ data: new Uint8Array(await res.arrayBuffer()), standardFontDataUrl: "/vendor/pdfjs/standard_fonts/", isEvalSupported: false, verbosity: 0 });
  try {
    const doc = await task.promise;
    const ids = new Map<string, string>();
    for (let i = 1; i <= doc.numPages; i++) for (const a of await (await doc.getPage(i)).getAnnotations()) if (a.subtype === "Widget" && a.fieldName) ids.set(a.fieldName, a.id);
    for (const [name, value] of Object.entries(f.values)) {
      const id = ids.get(name);
      if (!id) throw new Error(`Form field not found: ${name}`);
      doc.annotationStorage.setValue(id, { value });
    }
    return URL.createObjectURL(new Blob([await doc.saveDocument()], { type: "application/pdf" }));
  } finally {
    await task.destroy();
  }
}

export function CourtForms({ forms, blanks, zh = false, onFill }: { forms: CourtForm[]; blanks: string[]; zh?: boolean; onFill?: () => void }) {
  const key = JSON.stringify(forms);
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
          ? "法院的正式表格我们替你填好。你看一遍，改掉不对的地方，签名，交给法院。填写只在你这台设备上进行，内容不会传给我们。"
          : "We fill in the court's own forms for you. Read them, correct anything that is not exactly right, sign, and file. This happens on your device; the forms are not sent to us."}
      </p>
      {blanks.length > 0 && (
        <details>
          <summary style={{ minHeight: 44, display: "flex", alignItems: "center", cursor: "pointer" }}>{zh ? `还有 ${blanks.length} 项你没说过，表上先空着` : `${blanks.length} answers you have not given yet stay blank`}</summary>
          <ul style={{ paddingLeft: 20 }}>{blanks.map((b) => <li key={b}>{b}</li>)}</ul>
        </details>
      )}
      {ready ? (
        <ul style={{ listStyle: "none", padding: 0, margin: 0 }}>
          {forms.map((f, i) => (
            <li key={f.name}>
              <a href={ready[i]} download={f.name} style={{ minHeight: 44, display: "flex", alignItems: "center", textDecoration: "underline" }}>{f.title}</a>
            </li>
          ))}
        </ul>
      ) : (
        <button type="button" className={styles.idrOpenMail} style={{ minHeight: 44 }} disabled={state === "busy"} onClick={run}>
          {state === "busy" ? (zh ? "正在填表" : "Filling in the forms") : zh ? "替我填好法院表格" : "Fill in the court forms"}
        </button>
      )}
      {state === "failed" && <p role="alert">{zh ? "表格没填成，请再点一次。" : "The forms could not be filled in. Please try again."}</p>}
    </div>
  );
}
