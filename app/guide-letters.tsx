"use client";

import { useState } from "react";
import { MANIFESTS } from "@/lib/fretgone/features/defs";
import type { Answers } from "@/lib/fretgone/features/types";
import styles from "./home.module.css";
import { AccountDisputePreview } from "./account-dispute-preview";
import { BoardSeatsPreview } from "./board-seats-preview";
import { ContractorNoticePreview } from "./contractor-notice-preview";
import { CourtRecordsPreview } from "./court-records-preview";
import { EvChargerPreview } from "./ev-charger-preview";
import { FinancialDiscussionPreview } from "./financial-discussion-preview";
import { FinancialObligationsPreview } from "./financial-obligations-preview";
import { FineDisputePreview } from "./fine-dispute-preview";
import { FollowUpPreview } from "./follow-up-preview";
import { GroupActionPreview } from "./group-action-preview";
import { IdrIntakePreview } from "./idr-intake-preview";
import { InjunctiveReliefPreview } from "./injunctive-relief-preview";
import { NeighborLeakPreview } from "./neighbor-leak-preview";
import { NeighborRulesPreview } from "./neighbor-rules-preview";
import { RecordsRequestPreview } from "./records-request-preview";
import { SpecialMeetingPreview } from "./special-meeting-preview";
import { WaterStartPreview } from "./water-start-preview";
import { OwnerPowerPreview, type PowerId } from "./owner-power-preview";
import { POWERS } from "@/workers/gmail/owner-powers.mjs";
import { DraftLinks } from "./webmail-links";

// 手写页面的功能：原样搬进对话里，答案经 use-prefill 自己填上。页面本身没有 id，放两份不打架。
const PAGES: Record<string, () => React.ReactNode> = {
  "account-dispute": () => <AccountDisputePreview />,
  "board-seats": () => <BoardSeatsPreview />,
  "contractor-notice": () => <ContractorNoticePreview />,
  "court-records": () => <CourtRecordsPreview />,
  "ev-charger": () => <EvChargerPreview />,
  "financial-discussion": () => <FinancialDiscussionPreview />,
  "financial-obligations": () => <FinancialObligationsPreview />,
  "fine-dispute": () => <FineDisputePreview />,
  "follow-up": () => <FollowUpPreview />,
  "group-action": () => <GroupActionPreview />,
  idr: () => <IdrIntakePreview subject="Formal IDR Request" />,
  adr: () => <IdrIntakePreview mode="adr" subject="Formal ADR Request" />,
  "injunctive-relief": () => <InjunctiveReliefPreview />,
  "neighbor-leak": () => <NeighborLeakPreview />,
  "neighbor-rules": () => <NeighborRulesPreview />,
  "records": () => <RecordsRequestPreview />,
  "special-meeting": () => <SpecialMeetingPreview />,
  "water-start": () => <WaterStartPreview />,
  ...Object.fromEntries(Object.keys(POWERS).map((id) => [id, () => <OwnerPowerPreview id={id as PowerId} />])),
};
const slugOf = (href: string) => /^\/(?:#)?([\w-]+?)(?:-preview)?$/.exec(href)?.[1] ?? "";

function InlinePage({ slug, title, values }: { slug: string; title: string; values: Answers }) {
  const [open, setOpen] = useState(false);
  return (
    <details
      className={styles.idrDraftWrap}
      onToggle={(e) => {
        if (!e.currentTarget.open || open) return;
        // 先把答案存下，页面组件一挂上就读到。
        try {
          if (Object.keys(values).length) sessionStorage.setItem(`fg-prefill:${slug}`, JSON.stringify(values));
        } catch {}
        setOpen(true);
      }}
    >
      <summary style={{ minHeight: 44, display: "flex", alignItems: "center", cursor: "pointer", fontWeight: 600 }}>Ready to use: {title}</summary>
      {open && <div className={styles.idrPanel}>{PAGES[slug]()}</div>}
    </details>
  );
}

// 聊天里直接出信（2026-12-19 jimmy：开发和 AI 要一体，“无非就是连一种连接的动作”）。信就是各功能说明书里现成的纯函数，
// 这里拿导购问到的答案去调它：功能改了、新增了，这里自动跟着有，不用另外做页面。
export function GuideLetters({ items, onOpen }: { items: { id: string; title: string; href: string; values: Answers }[]; onOpen: (id: string) => void }) {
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
  const pages = items.filter((i) => !MANIFESTS.some((x) => x.id === i.id) && PAGES[slugOf(i.href)]);
  // 单独页面的功能（/amendment、/settlement、/inspection）：给个按钮过去，答案先存好。
  const away = items.filter((i) => !MANIFESTS.some((x) => x.id === i.id) && !PAGES[slugOf(i.href)]);
  if (!letters.length && !pages.length && !away.length) return null;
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
      {pages.map((i) => (
        <InlinePage key={i.id} slug={slugOf(i.href)} title={i.title} values={i.values} />
      ))}
      {away.map((i) => (
        <a
          key={i.id}
          className={styles.idrDraftWrap}
          style={{ minHeight: 44, display: "flex", alignItems: "center", fontWeight: 600 }}
          href={i.href}
          onClick={() => {
            onOpen(i.id);
            try {
              if (Object.keys(i.values).length) sessionStorage.setItem(`fg-prefill:${slugOf(i.href)}`, JSON.stringify(i.values));
            } catch {}
          }}
        >
          Open: {i.title}
        </a>
      ))}
    </section>
  );
}
