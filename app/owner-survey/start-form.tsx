"use client";

import { type FormEvent, useEffect, useState } from "react";
import type { RecordsDraft } from "@/lib/fretgone/owner-survey/from-records";
import { usePrefill } from "../use-prefill";
import styles from "../violation/[key]/violation.module.css";
import { type Content, ContentFields, inDays, payload } from "./content-fields";
import { tr } from "./zh";

const EMPTY: Content = { question: "", background: "", choices: [{ id: 1, text: "", cost: "", per: "year" }, { id: 2, text: "", cost: "", per: "year" }], many: false, day: "" };

/** draft：从查账那封信带过来的，发起人就是要记录的那位业主；他自己家先放进名单。 */
export function StartForm({ draft = null, zh = false }: { draft?: RecordsDraft | null; zh?: boolean }) {
  const t = tr(zh);
  const [content, setContent] = useState<Content>(() => (draft ? { ...EMPTY, question: draft.question, background: draft.background, choices: draft.choices.map((text, i) => ({ id: i + 1, text, cost: "", per: "year" })) } : EMPTY));
  const [owners, setOwners] = useState(draft?.home ? `${[draft.home, draft.name, draft.email].filter(Boolean).join(", ")}\n` : "");
  const [by, setBy] = useState(draft ? "owner" : "board");
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");
  // 截止先替他填好：十天。放在这里填，免得服务器和浏览器的日期对不上。
  useEffect(() => setContent((c) => (c.day ? c : { ...c, day: inDays(10) })), []);
  const [who, setWho] = useState({ hoaName: draft?.hoaName ?? "", name: draft?.name ?? "" });
  // 聊天里说过的先填好；方案用分号隔开，不够两个就留空行给他写。清单和邮箱只有他自己有，不填。
  usePrefill("owner-survey", (v) => {
    if (draft) return;
    const said = (v.choices ?? "").split(/[;\n]+/).map((x) => x.trim()).filter(Boolean).slice(0, 6);
    setContent((c) => ({
      ...c, question: v.question || c.question, background: v.background || c.background,
      choices: said.length ? Array.from({ length: Math.max(2, said.length) }, (_, i) => ({ id: i + 1, text: said[i] ?? "", cost: "", per: "year" })) : c.choices,
    }));
    if (v.by === "owner" || v.by === "board") setBy(v.by);
    setWho((w) => ({ hoaName: v.hoaName || w.hoaName, name: v.name || w.name }));
  });

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const d = Object.fromEntries(new FormData(e.currentTarget));
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/fretgone/owner-survey/start", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({
        ...payload(content), ...who, email: d.email, directors: d.directors, owners, by, from: draft?.from, tz: Intl.DateTimeFormat().resolvedOptions().timeZone }) });
      const x = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) throw new Error(x.error);
      setSent(true);
    } catch (err) {
      setError(t((err instanceof Error && err.message) || "Please try again."));
    } finally {
      setBusy(false);
    }
  };
  if (sent) return <section className={styles.card} role="status"><h2>{t("Check your email")}</h2><p>{t("We sent you one link. Read the survey there the way owners will see it, change what you like, and send it. No owner has been contacted.")}</p></section>;
  const lines = owners.split(/\r?\n/).filter((l) => l.trim()).length;
  return (
    <form className={styles.form} onSubmit={submit}>
      <section className={styles.card}>
        <h2>{t("What to ask")}</h2>
        {draft && <p className={styles.muted}>{t(draft.own ? "Filled in from your letter. Change anything. Take out other owners’ names and account numbers before it goes out." : "Filled in from your records request. Change anything. Take out other owners’ names and account numbers before it goes out.")}</p>}
        <ContentFields value={content} onChange={setContent} homes={lines > 1 ? lines : 0} zh={zh} />
      </section>
      <section className={styles.card}>
        <h2>{t("Who answers")}</h2>
        <label>{t("Every owner, one per line: unit or address, name, email")}<textarea rows={6} required maxLength={60000} value={owners} onChange={(e) => setOwners(e.target.value)} autoCapitalize="none" spellCheck={false} placeholder={"12 Oak Lane, Ana Ruiz, ana@example.com\n14 Oak Lane, Sam Cole, sam@example.com"} /></label>
        <p className={styles.muted}>{by === "owner" ? t("Put your own home on it too. No list? Your own home is enough: you get one link to pass on, and neighbors add themselves. ") : ""}{t(by === "owner" ? "You can paste it from a spreadsheet. Two owners of one home count as one answer. No email? Leave it out, and print a note for that door with its own link." : "You can paste it from a spreadsheet. Two owners of one home count as one answer. No email? Leave it out, and enter that home’s answer yourself when you have it.")}</p>
      </section>
      <section className={styles.card}>
        <h2>{t("You")}</h2>
        <label>{t("I am")}<select value={by} onChange={(e) => setBy(e.target.value)}><option value="board">{t("On the board, or the manager")}</option><option value="owner">{t("An owner")}</option></select></label>
        <label>{t("Association’s name")}<input required maxLength={200} autoComplete="organization" value={who.hoaName} onChange={(e) => setWho({ ...who, hoaName: e.target.value })} /></label>
        <label>{t("Your name")}<input required maxLength={100} autoComplete="name" value={who.name} onChange={(e) => setWho({ ...who, name: e.target.value })} /></label>
        <label>{t("Your email")}<input name="email" type="email" required maxLength={254} autoComplete="email" defaultValue={draft?.email} /></label>
        <label>{t(by === "owner" ? "Directors’ emails (optional, you can add them later)" : "The other directors’ emails (optional)")}<textarea name="directors" rows={2} inputMode="email" autoCapitalize="none" spellCheck={false} placeholder="luis@example.com" /></label>
        <p className={styles.muted}>{t(by === "owner" ? "They hear about it when you send it to the owners, and get the result. The letters say you are asking, not the board." : "They get the result too.")}</p>
      </section>
      {error && <p role="alert" className={styles.error}>{error}</p>}
      <button type="submit" className={styles.primary} disabled={busy}>{t(busy ? "Sending" : "Send it to me first")}</button>
    </form>
  );
}
