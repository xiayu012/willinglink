"use client";

import { onlyTheirKind } from "@/lib/fretgone/features/home-kind";
import { withAlsoAsk } from "@/lib/fretgone/brain/also-ask";
import { cardText } from "@/lib/fretgone/brain/card-text";
import { useEffect, useRef, useState } from "react";
import { MANIFESTS } from "@/lib/fretgone/features/defs";
import { blanksOf, type Answers } from "@/lib/fretgone/features/types";
import { CourtForms } from "./court-forms";
import { CourtTrip } from "./court-trip";
import { AssessmentStart } from "./assessment-start";
import { EvidenceStart } from "./evidence-start";
import styles from "./home.module.css";
import { CourtRecordsPreview } from "./court-records-preview";
import { FinancialObligationsPreview } from "./financial-obligations-preview";
import { GroupActionPreview } from "./group-action-preview";
import { IdrIntakePreview } from "./idr-intake-preview";
import { InjunctiveReliefPreview } from "./injunctive-relief-preview";
import { NeighborLeakPreview } from "./neighbor-leak-preview";
import { NeighborRulesPreview } from "./neighbor-rules-preview";
import { JointLetter } from "./joint-letter";
import { LienDeadline } from "./lien-deadline";
import { OwnerSeatsStart } from "./owner-seats-start";
import { PresuitDeadline } from "./presuit-deadline";
import { PublicRecordsDate } from "./public-records-date";
import { HazardFiling } from "./hazard-filing";
import { SpecialMeetingPreview } from "./special-meeting-preview";
import { WaterStartPreview } from "./water-start-preview";
import { OwnerPowerPreview, type PowerId } from "./owner-power-preview";
import { POWERS } from "@/workers/gmail/owner-powers.mjs";
import { MailOptions } from "./mail-options";
import { withLang } from "./owner-survey/zh";
import { useZhPanel } from "./panel-zh";
import { CopyLetter, DraftLinks, MailedIt } from "./webmail-links";
import { blanksIn, fillBlankSlots, NAME_BLANK, UNIT_BLANK } from "@/lib/fretgone/brain/letter-blanks";
import { stillIn } from "@/lib/fretgone/brain/check-list";
import type { Edit } from "@/lib/fretgone/brain/letter-boxes";
import type { SendAs } from "@/lib/fretgone/brain/things";

// 手写页面的功能：原样搬进对话里，答案经 use-prefill 自己填上。页面本身没有 id，放两份不打架。
const PAGES: Record<string, () => React.ReactNode> = {
  "court-records": () => <CourtRecordsPreview />,
  "financial-obligations": () => <FinancialObligationsPreview />,
  "group-action": () => <GroupActionPreview />,
  idr: () => <IdrIntakePreview subject="Formal IDR Request" />,
  adr: () => <IdrIntakePreview mode="adr" subject="Formal ADR Request" />,
  "injunctive-relief": () => <InjunctiveReliefPreview />,
  "neighbor-leak": () => <NeighborLeakPreview />,
  "neighbor-rules": () => <NeighborRulesPreview />,
  "special-meeting": () => <SpecialMeetingPreview />,
  "water-start": () => <WaterStartPreview />,
  ...Object.fromEntries(Object.keys(POWERS).map((id) => [id, () => <OwnerPowerPreview id={id as PowerId} />])),
};
const slugOf = (href: string) => /^\/(?:#)?([\w-]+?)(?:-preview)?$/.exec(href)?.[1] ?? "";

function InlinePage({ slug, title, values, zh, start }: { slug: string; title: string; values: Answers; zh: boolean; /** 这一轮刚备好、又没有别的信时直接展开（2026-12-22 手机挑刺：AI 说信在屏幕上，屏幕上只有一行折着的标题）。 */ start: boolean }) {
  const [open, setOpen] = useState(false);
  const panel = useRef<HTMLDivElement>(null);
  useZhPanel(panel, zh && open);
  return (
    <details
      open={start || undefined}
      className={`${styles.idrDraftWrap} ${styles.letterCard}`}
      onToggle={(e) => {
        if (!e.currentTarget.open || open) return;
        // 先把答案存下，页面组件一挂上就读到。
        try {
          if (Object.keys(values).length) sessionStorage.setItem(`fg-prefill:${slug}`, JSON.stringify(values));
        } catch {}
        setOpen(true);
      }}
    >
      <summary style={{ minHeight: 44, display: "flex", alignItems: "center", cursor: "pointer", fontWeight: 600 }}>{zh ? "可以用了：" : "Ready to use: "}{title}</summary>
      {open && <div ref={panel} className={styles.idrPanel}>{PAGES[slug]()}</div>}
    </details>
  );
}

// 聊天里直接出信（2026-12-19 jimmy：开发和 AI 要一体，“无非就是连一种连接的动作”）。信就是各功能说明书里现成的纯函数，
// 这里拿导购问到的答案去调它：功能改了、新增了，这里自动跟着有，不用另外做页面。
export function GuideLetters({ items, onOpen, zh = false, fresh = true, home, solo = false }: { /** 只有这一封、外面已经有一句话说它：不再套一层标题。 */ solo?: boolean; /** 他话里说过的州（只说了一个时）：功能页打开就选好，不再问一遍。 */ home?: string; zh?: boolean; /** 信是这一轮刚写好或改过的：展开；只是接着问话时收成一行，别把新问题顶出屏幕。 */ fresh?: boolean; items: { id: string; title: string; href: string; values: Answers; lawNote?: string; alsoAsk?: string[] }[]; onOpen: (id: string) => void }) {
  // 他在框里改过的字；答案变了、信重新生成时以新信为准。
  const [edits, setEdits] = useState<Record<string, { from: string; subject: string; text: string }>>({});
  const [typedTo, setTypedTo] = useState<Record<string, string>>({});
  const [ref] = useState(() => Math.random().toString(36).slice(2, 10));
  const letters = items.flatMap((item) => {
    const m = MANIFESTS.find((x) => x.id === item.id);
    if (!m) return [];
    const answers: Answers = { ...m.defaults, ...item.values };
    // 信随州变的功能：还没问到州就先不出信。
    const gate = m.fields.find((f) => f.kind === "state" && ((f.required && (!f.requiredWhen || f.requiredWhen(answers))) || f.gate));
    if (gate && !answers[gate.key]) return [];
    const body = withAlsoAsk(onlyTheirKind(m.letter(answers), answers.homeKind), item.alsoAsk) + (item.lawNote ? `\n\n${item.lawNote}` : "");
    if (!body) return [];
    // 第二封（寄给另一方）：紧跟在后面，收件人、标题各用自己的。
    const second = m.second?.(answers);
    return [{ m, item, answers, body, second: null as null | { recipient: string; subject: string; watch?: boolean } }, ...(second ? [{ m, item: { ...item, id: `${item.id}:second`, title: second.title }, answers, body: second.body, second }] : [])];
  });
  const atHome = (values: Answers): Answers => (home && !values.state ? { ...values, state: home } : values);
  const pages = items.filter((i) => !MANIFESTS.some((x) => x.id === i.id) && PAGES[slugOf(i.href)]);
  // 单独页面的功能（/amendment、/settlement、/inspection）：给个按钮过去，答案先存好。
  const away = items.filter((i) => !MANIFESTS.some((x) => x.id === i.id) && !PAGES[slugOf(i.href)]);
  if (!letters.length && !pages.length && !away.length) return null;
  return (
    <section aria-label="Your letters">
      {letters.map(({ m, item, answers, body, second }) => {
        const made = second ? second.subject : typeof m.subject === "string" ? m.subject : m.subject(answers, ref);
        const edit = edits[item.id]?.from === body ? edits[item.id] : undefined;
        const text = edit?.text ?? body, subject = edit?.subject ?? made;
        const sendTo = typedTo[item.id] ?? (second ? "" : m.sendTo?.(answers) ?? "");
        const mailable = second ? true : m.mailable?.(answers) ?? true;
        const change = (next: { subject: string; text: string }) => setEdits((x) => ({ ...x, [item.id]: { from: body, ...next } }));
        return (
          // 不折起来：每封信的草稿和发送按钮都直接看得见。几封时上面写是哪一封。
          <div key={item.id} className={solo ? styles.idrDraftWrap : `${styles.idrDraftWrap} ${styles.letterCard}`}>
            {!solo && <p style={{ margin: "10px 0 0", fontWeight: 700, fontSize: 16, lineHeight: 1.35 }}>{second ? item.title : (zh && cardText(item.id, item.title, "").zh?.title) || item.title}</p>}
            <LetterBox zh={zh} small={letters.length > 1} text={text} onText={(v) => change({ subject, text: v })}
              {...(mailable ? { to: sendTo, onTo: (v: string) => setTypedTo((t) => ({ ...t, [item.id]: v })), toHint: second ? second.recipient : m.recipient, subject, onSubject: (v: string) => change({ subject: v, text }) } : {})} />
            <BlankNote zh={zh} text={`${mailable ? subject : ""} ${text}`} />
            {mailable ? <DraftLinks fallback zh={zh} watch={second ? second.watch !== false : typeof m.watch === "function" ? m.watch(answers) : m.watch ?? true} cc={second?.watch === false ? undefined : m.cc} className={styles.idrOpenMail} to={sendTo} subject={subject} body={text} onOpen={() => onOpen(item.id)} /> : <CopyLetter zh={zh} text={text} />}
            {m.joint && <JointLetter zh={zh} items={m.joint(answers)} answers={answers} onOpen={() => onOpen(item.id)} />}
            {m.block === "owner-seats" && <OwnerSeatsStart zh={zh} answers={answers} />}
            {m.forms && <CourtForms zh={zh} forms={m.forms(answers)} blanks={blanksOf(m, answers)} filing={m.filing?.(answers, new Date().toLocaleDateString("en-CA", { timeZone: "America/Los_Angeles" }))} />}
            {m.courtTrip && typeof answers.state === "string" && <CourtTrip kind={m.courtKind} zh={zh} state={answers.state} place={typeof answers.county === "string" && answers.county ? `${answers.county} County` : typeof answers.place === "string" ? answers.place : ""} statement={m.forms?.(answers).some((f) => !f.file.startsWith("harassment/")) ? "" : text} />}
            {m.block === "evidence" && <EvidenceStart zh={zh} answers={answers} />}
            {m.block === "assessment" && <AssessmentStart answers={answers} />}
            {m.block === "harassment-evidence" && <EvidenceStart kind="harassment" zh={zh} answers={answers} />}
            {m.block === "lien-deadline" && <LienDeadline zh={zh} answers={answers} notice={text} />}
            {m.block === "public-records-date" && <PublicRecordsDate zh={zh} answers={answers} letter={text} />}
            {m.block === "hazard-filing" && <HazardFiling zh={zh} answers={answers} report={text} />}
            {m.block === "presuit-deadline" && <PresuitDeadline zh={zh} answers={answers} paper={text} />}
          </div>
        );
      })}
      {pages.map((i, n) => (
        <InlinePage key={i.id} slug={slugOf(i.href)} title={(zh && cardText(i.id, i.title, "").zh?.title) || i.title} values={atHome(i.values)} zh={zh} start={fresh && !letters.length && n === pages.length - 1} />
      ))}
      {away.map((i) => (
        <a
          key={i.id}
          className={`${styles.idrDraftWrap} ${styles.letterCard}`}
          style={{ minHeight: 48, display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, fontWeight: 600, textDecoration: "none" }}
          href={withLang(i.href, zh)}
          onClick={() => {
            onOpen(i.id);
            try {
              const values = atHome(i.values);
              if (Object.keys(values).length) sessionStorage.setItem(`fg-prefill:${slugOf(i.href)}`, JSON.stringify(values));
            } catch {}
          }}
        >
          <span>{zh ? "打开：" : "Open: "}{(zh && cardText(i.id, i.title, "").zh?.title) || i.title}</span>
          <span aria-hidden="true">→</span>
        </a>
      ))}
    </section>
  );
}

/** 信里还留着的 [方括号]。[FG-…] 是追踪编号。 */
function BlankNote({ zh, text }: { zh: boolean; text: string }) {
  return blanksIn("", text).length ? <p style={{ margin: "4px 0 0", fontSize: 13, lineHeight: 1.4, color: "#556877" }}>{zh ? "发送前把 [方括号] 的地方填上。" : "Fill in the [brackets] before you send."}</p> : null;
}

/** 草稿小窗口（jimmy 2027-01-02：“保留那个草稿的那个窗口，只是说你搞得很小就是了”）：收件人、标题、正文都能改，正文矮、在框里滚。 */
function LetterBox({ zh, small, to, onTo, toHint, subject, onSubject, text, onText }: { zh: boolean; /** 不止一封：框再矮一点。 */ small?: boolean; to?: string; onTo?: (v: string) => void; toHint?: string; subject?: string; onSubject?: (v: string) => void; text: string; onText: (v: string) => void }) {
  const row = { display: "flex", alignItems: "center", gap: 8, marginTop: 8, fontSize: 14, color: "#556877" } as const;
  const name = { flex: "none", width: zh ? 44 : 54 } as const;
  const field = { flex: 1, minWidth: 0, margin: 0, padding: "6px 10px" } as const;
  return (
    <div data-letter="">
      {onTo && <label style={row}><span style={name}>{zh ? "收件人" : "To"}</span><input type="email" multiple className={styles.idrTo} style={field} aria-label={zh ? "收信人邮箱" : "Who it goes to (email)"} placeholder={toHint || "name@example.com"} value={to ?? ""} onChange={(e) => onTo(e.target.value)} /></label>}
      {onSubject && <label style={row}><span style={name}>{zh ? "标题" : "Subject"}</span><input type="text" className={styles.idrTo} style={field} aria-label={zh ? "邮件标题" : "Email subject"} value={subject ?? ""} onChange={(e) => onSubject(e.target.value)} /></label>}
      <textarea className={styles.idrDraft} aria-label={zh ? "信的正文" : "Letter"} value={text} onChange={(e) => onText(e.target.value)} style={{ display: "block", boxSizing: "border-box", height: small ? 120 : 168, marginTop: 8, padding: "8px 10px", lineHeight: 1.45 }} />
    </div>
  );
}

/** AI 自己写的信：没有功能说明书。写给董事会、经理的直接抄送带案号；写给小区以外的人，信里没有我们（own-letter.ts letterWatch）。
 *  收件人、标题、正文都在小窗口里，能改；改过的字带进邮件链接和复制里。信里的空，记过的姓名门牌自动填上。 */
export function OwnLetter({ subject, body, to = "", check = [], notes = [], unchecked = false, watch = "remind", zh = false, many = false, edit: was, onEdit, onOpen, sendAs, solo = false }: { /** 同 GuideLetters。 */ solo?: boolean; /** 这封信是开某一样用的：编号、标题、抄送在他点发送时由代码加（lib/fretgone/brain/things）。 */ sendAs?: SendAs; /** 不止一封：标题上写是哪一封。 */ many?: boolean; /** 他以前改过的。 */ edit?: Edit; /** 空自动填上了：告诉对话，AI 替他寄的也是这一份。 */ onEdit?: (e: Edit) => void; /** 写信时填的收信人；里面有邮箱地址才放进链接。 */ to?: string; subject: string; body: string; blanks?: number; /** 从信里拿出来、要他或律师确认的话。 */ notes?: string[]; /** 信里他没跟我们说过的句子：留在信里，请他核对。 */ check?: string[]; /** 这封信的事实没能核对。 */ unchecked?: boolean; watch?: true | "remind"; zh?: boolean; onOpen: () => void }) {
  const [{ text, title }, setDraft] = useState(() => ({ text: was?.text ?? body, title: was?.subject ?? subject }));
  // 他填过、改过的收信邮箱；没动过就用写信时带的地址，不算他打的。
  const [typed, setTyped] = useState(was?.to || undefined);
  const sendTo = typed ?? (to.match(/[\w.+%-]+@[\w-]+(?:\.[\w-]+)+/g) ?? []).join(",");
  // 姓名和门牌以前记在这个浏览器里的，自动带出。
  const [filled, setFilled] = useState<Record<string, string>>({});
  const kept = (b: string) => (/name and (?:unit|title)\]/i.test(b) ? "fg.sign" : b.match(NAME_BLANK) ? "fg.name" : !b.match(UNIT_BLANK) ? "" : /address/i.test(b) ? "fg.address" : "fg.unit");
  useEffect(() => {
    const saved: Record<string, string> = {};
    try {
      for (const { key, blank: b } of blanksIn(title, text)) { const v = kept(b) && (localStorage.getItem(kept(b)) || (kept(b) === "fg.sign" ? [localStorage.getItem("fg.name"), localStorage.getItem("fg.unit")].filter(Boolean).join(", ") : "")); if (v) saved[key] = v; }
    } catch {}
    setFilled(saved);
  }, [subject, body]);
  const shown = fillBlankSlots(text, filled), shownTitle = fillBlankSlots(title, filled, text);
  // 和刚写好时不一样了就记下。
  const tell = useRef(onEdit);
  tell.current = onEdit;
  const told = useRef(JSON.stringify([title, text, typed ?? ""]));
  useEffect(() => {
    const now = JSON.stringify([shownTitle, shown, typed ?? ""]);
    if (now === told.current) return;
    told.current = now;
    tell.current?.({ subject: shownTitle, text: shown, to: typed ?? "" });
  }, [shownTitle, shown, typed]);
  // 他直接改字：自动填的已经写进字里，清掉，不然后面的 [date] 会串位。
  const change = (t: string, b: string) => { setDraft({ title: t, text: b }); setFilled({}); };
  const stays = check.filter((x) => stillIn(x, shown));
  return (
    <div className={solo ? styles.idrDraftWrap : `${styles.idrDraftWrap} ${styles.letterCard}`}>
      {many && <p style={{ margin: "10px 0 0", fontWeight: 700, fontSize: 16, lineHeight: 1.35 }}>{shownTitle}</p>}
      <LetterBox zh={zh} small={many} to={sendTo} onTo={setTyped} subject={shownTitle} onSubject={(v) => change(v, shown)} text={shown} onText={(v) => change(shownTitle, v)} />
      <BlankNote zh={zh} text={`${shownTitle} ${shown}`} />
      {unchecked && <p style={{ margin: "6px 0 0", fontSize: 15, fontWeight: 700 }}>{zh ? "这封信里的事实这次没能核对，寄出前请您自己看一遍。" : "We could not check the facts in this letter this time. Please read them over before you send it."}</p>}
      {stays.length > 0 && (
        <div style={{ margin: "10px 0 0", padding: "12px 14px", borderRadius: 10, background: "#fbf3dc", fontSize: 15 }}>
          <p style={{ margin: 0, fontWeight: 700 }}>{zh ? "寄出前请核对信里这几句。这些您没有跟我们说过，不对的请改掉或删掉：" : "Before you send it, please check these lines in the letter. You did not tell us them, so change or delete any that are not true:"}</p>
          <ul style={{ margin: "4px 0 0", paddingLeft: 22, listStyle: "disc" }}>{stays.map((x) => <li key={x}>{x}</li>)}</ul>
        </div>
      )}
      {notes.length > 0 && (
        <div style={{ margin: "6px 0 0", fontSize: 15 }}>
          <p style={{ margin: 0, fontWeight: 700 }}>{zh ? "这几句没有放进信里，要先有人确认。确认属实再自己加上：" : "Left out of the letter until someone confirms it. Add it back yourself only if it is true:"}</p>
          <ul style={{ margin: "4px 0 0", paddingLeft: 22, listStyle: "disc" }}>{notes.map((x) => <li key={x}>{x}</li>)}</ul>
        </div>
      )}
      {sendAs ? (
        <DraftLinks fallback zh={zh} watch={false} cc={sendAs.cc} className={styles.idrOpenMail} to={sendTo} subject={`${sendAs.before}${shownTitle}${sendAs.after}`} body={shown} onOpen={() => { noteStart(sendAs); onOpen(); }} />
      ) : (
        <DraftLinks fallback zh={zh} watch={watch} className={styles.idrOpenMail} to={sendTo} subject={shownTitle} body={shown} onOpen={onOpen}
          more={<>
            <MailOptions selfOnly zh={zh} letter={shown} onPick={onOpen} />
            <MailedIt zh={zh} subject={shownTitle} body={shown} outside={watch !== true} onOpen={onOpen} />
          </>} />
      )}
    </div>
  );
}

/** 记下这个浏览器点开过这一封，往后查得到走到哪了。 */
function noteStart({ flow, ref }: SendAs) {
  const data = JSON.stringify({ flow, step: "draft_click", ref });
  if (!navigator.sendBeacon?.("/api/fretgone/event", new Blob([data], { type: "application/json" }))) void fetch("/api/fretgone/event", { method: "POST", headers: { "content-type": "application/json" }, body: data, keepalive: true }).catch(() => {});
}
