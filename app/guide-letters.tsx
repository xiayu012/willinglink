"use client";

import { useState } from "react";
import { MANIFESTS } from "@/lib/fretgone/features/defs";
import type { Answers } from "@/lib/fretgone/features/types";
import styles from "./home.module.css";
import { DraftLinks } from "./webmail-links";

// 聊天里直接出信（2026-12-19 jimmy：开发和 AI 要一体，“无非就是连一种连接的动作”）。信就是各功能说明书里现成的纯函数，
// 这里拿导购问到的答案去调它：功能改了、新增了，这里自动跟着有，不用另外做页面。
export function GuideLetters({ items, onOpen }: { items: { id: string; title: string; values: Answers }[]; onOpen: (id: string) => void }) {
  const [edits, setEdits] = useState<Record<string, { from: string; text: string }>>({});
  const [to, setTo] = useState<Record<string, string>>({});
  const [ref] = useState(() => Math.random().toString(36).slice(2, 10));
  const letters = items.flatMap((item) => {
    const m = MANIFESTS.find((x) => x.id === item.id);
    if (!m) return [];
    const answers: Answers = { ...m.defaults, ...item.values };
    // 信随州变的功能：还没问到州就先不出信。
    const gate = m.fields.find((f) => f.kind === "state" && (f.required || f.gate));
    if (gate && !answers[gate.key]) return [];
    const body = m.letter(answers);
    return body ? [{ m, item, answers, body }] : [];
  });
  if (!letters.length) return null;
  return (
    <section aria-label="Your letters">
      {letters.map(({ m, item, answers, body }) => {
        // 用户改过的字保留；答案变了、信重新生成时以新信为准。
        const edit = edits[item.id];
        const text = edit && edit.from === body ? edit.text : body;
        return (
          <details key={item.id} className={styles.idrDraftWrap} open={letters.length === 1}>
            <summary style={{ minHeight: 44, display: "flex", alignItems: "center", cursor: "pointer", fontWeight: 600 }}>Letter ready: {item.title}</summary>
            <input type="email" multiple placeholder={m.recipient} aria-label={m.recipient} value={to[item.id] ?? ""} onChange={(e) => setTo((t) => ({ ...t, [item.id]: e.target.value }))} style={{ width: "100%", minHeight: 44, marginBottom: 8 }} />
            <textarea className={styles.idrDraft} aria-label={`Editable letter: ${item.title}`} rows={14} value={text} onChange={(e) => setEdits((x) => ({ ...x, [item.id]: { from: body, text: e.target.value } }))} />
            <DraftLinks watch={typeof m.watch === "function" ? m.watch(answers) : m.watch !== false} cc={m.cc} className={styles.idrOpenMail} to={to[item.id] ?? ""} subject={typeof m.subject === "string" ? m.subject : m.subject(answers, ref)} body={text} onOpen={() => onOpen(item.id)} />
          </details>
        );
      })}
    </section>
  );
}
