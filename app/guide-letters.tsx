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
import { DraftLinks, MailedIt } from "./webmail-links";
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
  const [edits, setEdits] = useState<Record<string, { from: string; text: string }>>({});
  const [to, setTo] = useState<Record<string, string>>({});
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
      {letters.map(({ m, item, answers, body, second }, n) => {
        // 用户改过的字保留；答案变了、信重新生成时以新信为准。
        const edit = edits[item.id];
        const text = edit && edit.from === body ? edit.text : body;
        const sendTo = to[item.id] || (second ? "" : m.sendTo?.(answers) ?? "");
        const mailable = second ? true : m.mailable?.(answers) ?? true;
        return (
          <details key={item.id} className={solo ? styles.idrDraftWrap : `${styles.idrDraftWrap} ${styles.letterCard}`} open={solo || (fresh && n === letters.length - 1)}>
            {/* 手机界面检查 2026-12-23：几封信折在一起时看不出哪封是刚写的，标题又小又淡。标题放大，最新一封带个标记。 */}
            <summary style={{ minHeight: 48, display: solo ? "none" : "flex", alignItems: "center", gap: 8, cursor: "pointer", fontWeight: 700, fontSize: 16, lineHeight: 1.35 }}><span style={{ flex: 1, minWidth: 0 }}>{second ? `${zh ? "写好了：" : "Ready: "}${item.title}` : zh ? `写好了：${cardText(item.id, item.title, "").zh?.title ?? item.title}` : `Ready: ${item.title}`}</span>{letters.length > 1 && n === letters.length - 1 && <span style={{ flex: "none", padding: "2px 8px", borderRadius: 999, background: "var(--teal)", color: "#fff", fontSize: 12, fontWeight: 600 }}>{zh ? "最新" : "Newest"}</span>}</summary>
            {mailable && <input type="email" multiple className={styles.idrTo} placeholder={second ? second.recipient : zh ? "收信人邮箱" : m.recipient} aria-label={second ? second.recipient : m.recipient} value={sendTo} onChange={(e) => setTo((t) => ({ ...t, [item.id]: e.target.value }))} />}
            <AutoGrow className={styles.idrDraft} label={`Editable letter: ${item.title}`} value={text} onChange={(v) => setEdits((x) => ({ ...x, [item.id]: { from: body, text: v } }))} />
            {mailable && <DraftLinks zh={zh} watch={second ? second.watch !== false : typeof m.watch === "function" ? m.watch(answers) : m.watch ?? true} cc={second?.watch === false ? undefined : m.cc} className={styles.idrOpenMail} to={sendTo} subject={second ? second.subject : typeof m.subject === "string" ? m.subject : m.subject(answers, ref)} body={text} onOpen={() => onOpen(item.id)} />}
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
          </details>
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

/** AI 自己写的信：没有功能说明书，正文和收件人由他改。写给董事会、经理的直接抄送带案号；写给小区以外的人，信里没有我们（own-letter.ts letterWatch）。 */
/** 中文页面里最常留下的几格写中文，信里照旧是英文。 */
const ZH_LABEL: Record<string, string> = { "your name": "您的姓名（英文）", "your name and unit": "您的姓名（英文）和门牌或单元号", "name": "姓名（英文）", "your name and title": "您的姓名（英文）和职务", "title": "职务", "role": "职务", "your unit": "您的单元号", "your address": "您的地址", "signature": "签名（英文姓名）" };

export function OwnLetter({ subject, body, check = [], notes = [], unchecked = false, watch = "remind", zh = false, fresh = true, many = false, edit: was, onEdit, onOpen, sendAs, solo = false }: { /** 同 GuideLetters。 */ solo?: boolean; /** 这封信是开某一样用的：编号、标题、抄送在他点发送时由代码加（lib/fretgone/brain/things）。 */ sendAs?: SendAs; /** 不止一封：标题上写是哪一封。 */ many?: boolean; /** 他以前在这个框里改过的。 */ edit?: Edit; /** 他改了字、填了空或邮箱：告诉对话，AI 替他寄的也是这一份。 */ onEdit?: (e: Edit) => void; /** 这一轮刚写好的才展开；接着聊别的时收成一行，别让旧信占满屏幕（2026-12-26 手机走查）。 */ fresh?: boolean; subject: string; body: string; blanks?: number; /** 从信里拿出来、要他或律师确认的话。 */ notes?: string[]; /** 信里他没跟我们说过的句子：留在信里，请他核对。 */ check?: string[]; /** 这封信的事实没能核对。 */ unchecked?: boolean; watch?: true | "remind"; zh?: boolean; onOpen: () => void }) {
  const [text, setText] = useState(was?.text ?? body);
  const [to, setTo] = useState(was?.to ?? "");
  // 标题里常带 [unit number] 这类空，给他改（2026-12-24 走查）。
  const [title, setTitle] = useState(was?.subject ?? subject);
  // 剩下的空：一个不同的空一格，填一次信里处处换上；姓名和门牌记在这个浏览器里，下封自动带出。
  const [filled, setFilled] = useState<Record<string, string>>({});
  const slots = blanksIn(title, text);
  const kept = (b: string) => (/name and (?:unit|title)\]/i.test(b) ? "fg.sign" : b.match(NAME_BLANK) ? "fg.name" : !b.match(UNIT_BLANK) ? "" : /address/i.test(b) ? "fg.address" : "fg.unit");
  useEffect(() => {
    const saved: Record<string, string> = {};
    try {
      for (const { key, blank: b } of blanksIn(title, text)) { const v = kept(b) && (localStorage.getItem(kept(b)) || (kept(b) === "fg.sign" ? [localStorage.getItem("fg.name"), localStorage.getItem("fg.unit")].filter(Boolean).join(", ") : "")); if (v) saved[key] = v; }
    } catch {}
    setFilled((x) => ({ ...saved, ...x }));
  }, [subject, body]);
  const shown = fillBlankSlots(text, filled), shownTitle = fillBlankSlots(title, filled, text);
  // 和刚写好时不一样了就记下。
  const tell = useRef(onEdit);
  tell.current = onEdit;
  const told = useRef(JSON.stringify([was?.subject ?? subject, was?.text ?? body, was?.to ?? ""]));
  useEffect(() => {
    const now = JSON.stringify([shownTitle, shown, to]);
    if (now === told.current) return;
    told.current = now;
    tell.current?.({ subject: shownTitle, text: shown, to });
  }, [shownTitle, shown, to]);
  // 他直接改信：格子里填过的已经写进字里，格子清掉重数，不然后面的 [date] 会串位。
  const edit = (t: string, b: string) => { setTitle(t); setText(b); setFilled({}); };
  return (
    <details className={solo ? styles.idrDraftWrap : `${styles.idrDraftWrap} ${styles.letterCard}`} open={solo || fresh}>
      <summary style={{ minHeight: 48, display: solo ? "none" : "flex", alignItems: "center", gap: 8, cursor: "pointer", fontWeight: 700, fontSize: 16, lineHeight: 1.35 }}><span style={{ flex: 1, minWidth: 0 }}>{many ? `${zh ? "写好了：" : "Ready: "}${shownTitle}` : zh ? "写好了：您的信" : "Ready: your letter"}</span>{many && fresh && <span style={{ flex: "none", padding: "2px 8px", borderRadius: 999, background: "var(--teal)", color: "#fff", fontSize: 12, fontWeight: 600 }}>{zh ? "最新" : "Newest"}</span>}</summary>
      {/* 三格都在上面写名字，长得一样（2026-12-26 手机走查：只有这一格把名字写在框里）。 */}
      <p aria-hidden="true" style={{ margin: "0 0 2px", fontSize: 15, lineHeight: 1.35 }}>{zh ? "收信人邮箱" : "Who it goes to (email)"}</p>
      <input type="email" multiple className={styles.idrTo} placeholder="name@example.com" aria-label={zh ? "收信人邮箱" : "Who it goes to (email)"} value={to} onChange={(e) => setTo(e.target.value)} />
      {/* 框上面写明这是什么：信是英文，中文用户看不出这一框是主题（2026-12-26 手机走查）。 */}
      <p aria-hidden="true" style={{ margin: "6px 0 2px", fontSize: 15, lineHeight: 1.35 }}>{zh ? "邮件标题" : "Email subject"}</p>
      <AutoGrow className={styles.idrTo} label={zh ? "邮件标题" : "Email subject"} value={shownTitle} onChange={(v) => edit(v.replace(/\n/g, " "), shown)} />
      {slots.length > 0 && (
        <div>
          {slots.map(({ key, blank, label }) => (
            // 名字写在格子上面，填了字也看得出是哪一处（2026-12-26 手机走查：填完就认不出了）。
            <label key={key} style={{ display: "block", marginTop: 10, fontSize: 15, lineHeight: 1.35 }}>
              {(zh && ZH_LABEL[label.toLowerCase()]) || label}
              <input className={styles.idrTo} style={{ display: "block", width: "100%", boxSizing: "border-box", marginTop: 2 }} value={filled[key] ?? ""} onChange={(e) => { const v = e.target.value; setFilled((x) => ({ ...x, [key]: v })); try { if (kept(blank)) localStorage.setItem(kept(blank), v); } catch {} }} />
            </label>
          ))}
        </div>
      )}
      <AutoGrow className={styles.idrDraft} label="Editable letter" value={shown} onChange={(v) => edit(shownTitle, v)} />
      {unchecked && <p style={{ margin: "6px 0 0", fontSize: 15, fontWeight: 700 }}>{zh ? "这封信里的事实这次没能核对，寄出前请您自己看一遍。" : "We could not check the facts in this letter this time. Please read them over before you send it."}</p>}
      {check.filter((x) => stillIn(x, shown)).length > 0 && (
        <div style={{ margin: "10px 0 14px", padding: "12px 14px", borderRadius: 10, background: "#fbf3dc", fontSize: 15 }}>
          <p style={{ margin: 0, fontWeight: 700 }}>{zh ? "寄出前请核对信里这几句。这些您没有跟我们说过，不对的请改掉或删掉：" : "Before you send it, please check these lines in the letter. You did not tell us them, so change or delete any that are not true:"}</p>
          <ul style={{ margin: "4px 0 0", paddingLeft: 22, listStyle: "disc" }}>{check.filter((x) => stillIn(x, shown)).map((x) => <li key={x}>{x}</li>)}</ul>
        </div>
      )}
      {notes.length > 0 && (
        <div style={{ margin: "6px 0 0", fontSize: 15 }}>
          <p style={{ margin: 0, fontWeight: 700 }}>{zh ? "这几句没有放进信里，要先有人确认。确认属实再自己加上：" : "Left out of the letter until someone confirms it. Add it back yourself only if it is true:"}</p>
          <ul style={{ margin: "4px 0 0", paddingLeft: 22, listStyle: "disc" }}>{notes.map((x) => <li key={x}>{x}</li>)}</ul>
        </div>
      )}
      {sendAs ? (
        <DraftLinks zh={zh} watch={false} cc={sendAs.cc} className={styles.idrOpenMail} to={to} subject={`${sendAs.before}${shownTitle}${sendAs.after}`} body={shown} onOpen={() => { noteStart(sendAs); onOpen(); }} />
      ) : (<>
        <DraftLinks zh={zh} watch={watch} className={styles.idrOpenMail} to={to} subject={shownTitle} body={shown} onOpen={onOpen} />
        <MailOptions selfOnly zh={zh} letter={shown} onPick={onOpen} />
        <MailedIt zh={zh} subject={shownTitle} body={shown} outside={watch !== true} onOpen={onOpen} />
      </>)}
    </details>
  );
}

/** 记下这个浏览器点开过这一封，往后查得到走到哪了。 */
function noteStart({ flow, ref }: SendAs) {
  const data = JSON.stringify({ flow, step: "draft_click", ref });
  if (!navigator.sendBeacon?.("/api/fretgone/event", new Blob([data], { type: "application/json" }))) void fetch("/api/fretgone/event", { method: "POST", headers: { "content-type": "application/json" }, body: data, keepalive: true }).catch(() => {});
}

/** 信的文字框：按内容长高，不把最后一行切在半行（2026-12-22 手机挑刺：信框固定高度、要在框里再滑一次）。 */
function AutoGrow({ className, label, value, onChange }: { className: string; label: string; value: string; onChange: (v: string) => void }) {
  const ref = useRef<HTMLTextAreaElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const fit = () => { el.style.height = "auto"; el.style.height = `${el.scrollHeight + 2}px`; };
    fit();
    // 宽度变了（卡片刚展开、转屏）就重新量，不然框底下空一截（2026-12-23 手机挑刺）。
    let width = el.clientWidth;
    const watch = new ResizeObserver(() => { if (el.clientWidth !== width) { width = el.clientWidth; fit(); } });
    watch.observe(el);
    return () => watch.disconnect();
  }, [value]);
  return <textarea ref={ref} className={className} aria-label={label} rows={1} value={value} onChange={(e) => onChange(e.target.value)} style={{ overflow: "hidden", resize: "none" }} />;
}
