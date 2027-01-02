"use client";

import { useEffect, useState } from "react";
import type { Handed as Data } from "@/lib/fretgone/handoff";
import type { Edit } from "@/lib/fretgone/brain/letter-boxes";
import { OwnLetter } from "../../guide-letters";
import { browserId } from "../../hand-off";
import { Sources } from "../../sources";
import styles from "../../home.module.css";

type Got = { status: "open" | "claimed" | "sent" | "revoked"; mine: boolean; taken: boolean; from: string; zh: boolean; handed?: Data };
const button = { display: "block", width: "100%", minHeight: 48, marginTop: 14, border: "2px solid var(--teal)", borderRadius: 999, background: "var(--teal)", color: "#fff", fontSize: 16, fontWeight: 600 } as const;
const small = { fontSize: 12, lineHeight: 1.5, color: "#09364e", whiteSpace: "pre-wrap", overflowWrap: "anywhere" } as const;

export function Handed({ token }: { token: string }) {
  const [got, setGot] = useState<Got | null>(null);
  const [error, setError] = useState("");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [agreed, setAgreed] = useState(false);
  const [sentTo, setSentTo] = useState("");
  const [busy, setBusy] = useState(false);
  const [edit, setEdit] = useState<Edit>();
  const load = async () => {
    const res = await fetch(`/api/open/handoff?token=${token}`).catch(() => null);
    if (res?.ok) setGot(await res.json());
    else setError(res?.status === 404 ? "This link does not work. Ask the person who sent it for a new one." : "We could not open this just now. Please try again.");
  };
  useEffect(() => { browserId(); load(); }, []);
  const post = async (body: object) => {
    const res = await fetch("/api/open/handoff", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ token, ...body }) }).catch(() => null);
    const out = res ? await res.json().catch(() => ({})) : {};
    return { ok: Boolean(res?.ok), ...(out as { error?: string; sentTo?: string }) };
  };
  const zh = got?.zh ?? false;
  const t = (en: string, cn: string) => (zh ? cn : en);
  const who = got?.from || t("Someone who knows you", "您的一位朋友");
  const claim = async () => {
    setBusy(true);
    const out = await post({ op: "claim" });
    setError(out.ok ? "" : t("This link has already been opened by someone else.", "这个链接已经被别人打开了。"));
    await load();
    setBusy(false);
  };
  const data = got?.handed;
  const letter = data ? { subject: edit?.subject ?? data.letter.subject, text: edit?.text ?? data.letter.body, to: edit?.to ?? data.letter.to } : undefined;
  const send = async () => {
    if (!letter) return;
    setBusy(true);
    setError("");
    const out = await post({ op: "send", name, email, to: letter.to, subject: letter.subject, letter: letter.text });
    if (out.ok) setSentTo(out.sentTo ?? email);
    else setError(out.error ?? t("That did not go through. Please try again.", "没发成，请再试一次。"));
    setBusy(false);
  };
  /** 寄出以后接着拉邻居：首页开一段带着这件事和这封信的对话。 */
  const neighbors = () => {
    if (!data || !letter) return;
    const ask = t("Is anyone else around you dealing with the same thing? Tell me, and we can bring your neighbors in: a joint letter, signatures or a vote.", "还有谁家也这样？告诉我，我帮您拉邻居一起联名或投票。");
    const full = `Subject: ${letter.subject}\n\n${letter.text}`, about = data.matter ? `${data.matter}\n\n` : "";
    const next = { lines: [{ who: "ai", text: `${about}${full}\n\n${ask}` }], drafts: [], state: { drafts: [], messages: [{ role: "user", content: data.matter || letter.subject }, { role: "assistant", content: `${full}\n\n${ask}` }] } };
    try {
      sessionStorage.setItem("fg-brain", JSON.stringify(next));
      localStorage.setItem("fg-brain", JSON.stringify(next));
    } catch {}
    window.location.href = "/";
  };
  return (
    <main className={styles.site} style={{ maxWidth: 640, margin: "0 auto", padding: "24px 16px 60px" }}>
      {!got && !error && <p>…</p>}
      {got && !data && got.status !== "revoked" && (
        <>
          <h1 style={{ fontSize: 24, lineHeight: 1.3, letterSpacing: "normal" }}>{t(`${who} got your letter ready. It only needs your OK.`, `${who}替您把信写好了，就差您点头。`)}</h1>
          {got.mine ? <p>{t("This is the link you made. Send it to the person it is for.", "这是您做的链接，发给本人就行。")}</p>
            : got.status === "open" ? <button type="button" style={button} disabled={busy} onClick={claim}>{t("Open my letter", "打开我的信")}</button>
            : <p>{t("This link has already been opened on another phone or computer.", "这个链接已经在别的手机或电脑上打开了。")}</p>}
        </>
      )}
      {got?.status === "revoked" && <p>{t("The person who sent this link took it back.", "发链接的人把它收回了。")}</p>}
      {data && letter && (
        <>
          <h1 style={{ fontSize: 22, lineHeight: 1.3, letterSpacing: "normal" }}>{t(`${who} got your letter ready.`, `${who}替您把信写好了。`)}</h1>
          {data.matter && <><p style={{ margin: "14px 0 4px", fontWeight: 700 }}>{t("What it is about", "事情经过")}</p><p style={{ whiteSpace: "pre-wrap", fontSize: 15, lineHeight: 1.5 }}>{data.matter}</p></>}
          <OwnLetter zh={zh} subject={data.letter.subject} body={data.letter.body} edit={{ subject: letter.subject, text: letter.text, to: letter.to }} onEdit={(e) => setEdit((was) => ({ ...e, to: was?.to }))} onOpen={() => {}} />
          <div style={{ marginTop: 16 }}><Sources list={data.sources} zh={zh} /></div>
          {sentTo ? (
            <p role="status" style={{ padding: 14, border: "2px solid var(--teal)", borderRadius: 12 }}>{t(`We emailed the letter to ${sentTo} for you to check. Reply to that email with the single word YES and we send it. Nothing goes out before that.`, `信已发到 ${sentTo} 给您过目。回那封邮件一个词 YES，我们就寄出；点头之前什么都不寄。`)}</p>
          ) : got.status !== "sent" && (
            <section style={{ marginTop: 16 }}>
              <p style={{ margin: 0, fontWeight: 700 }}>{t("Or we send it for you and watch for the answer", "或者我们替您寄，并盯着回音")}</p>
              <input type="email" multiple className={styles.idrTo} style={{ display: "block", width: "100%", boxSizing: "border-box", marginTop: 8, fontSize: 16 }} aria-label={t("Who it goes to (email)", "收信人邮箱")} placeholder={t("Who it goes to (email)", "收信人邮箱")} value={letter.to} onChange={(e) => setEdit((was) => ({ ...was, to: e.target.value }))} />
              <input className={styles.idrTo} style={{ display: "block", width: "100%", boxSizing: "border-box", marginTop: 8, fontSize: 16 }} aria-label={t("Your name", "您的名字")} placeholder={t("Your name", "您的名字")} value={name} onChange={(e) => setName(e.target.value)} />
              <input type="email" className={styles.idrTo} style={{ display: "block", width: "100%", boxSizing: "border-box", marginTop: 8, fontSize: 16 }} aria-label={t("Your email", "您的邮箱")} placeholder={t("Your email", "您的邮箱")} value={email} onChange={(e) => setEmail(e.target.value)} />
              <label style={{ display: "flex", gap: 10, alignItems: "center", minHeight: 48, fontSize: 15 }}><input type="checkbox" style={{ width: 22, height: 22, flex: "none" }} checked={agreed} onChange={(e) => setAgreed(e.target.checked)} />{t("I have read it and the facts are right.", "我看过了，里面的事实是对的。")}</label>
              <button type="button" style={{ ...button, opacity: agreed ? 1 : 0.55 }} disabled={busy || !agreed || !name.trim() || !email.trim()} onClick={send}>{t("Email it to me to approve", "发到我邮箱，我点头再寄")}</button>
            </section>
          )}
          {!sentTo && got.status !== "sent" && <button type="button" style={{ ...button, background: "#fff", color: "var(--teal)" }} onClick={async () => { await post({ op: "sent" }); await load(); }}>{t("I sent it myself", "我自己寄出了")}</button>}
          {(sentTo || got.status === "sent") && <button type="button" style={button} onClick={neighbors}>{t("Anyone else dealing with this? Bring in neighbors", "还有谁家也这样？拉邻居一起")}</button>}
        </>
      )}
      {error && <p role="alert" style={{ color: "#8f1d14" }}>{error}</p>}
    </main>
  );
}
