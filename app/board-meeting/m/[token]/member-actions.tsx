"use client";

import { useRouter } from "next/navigation";
import { type FormEvent, useState } from "react";
import { Check, FileCheck2, PenLine } from "lucide-react";
import styles from "../../../settlement/settlement.module.css";
import choice from "./choice.module.css";

type Me = { name: string; willingSigner: boolean; willingSecretary: boolean; vote: string | null; signed: boolean };

export function MemberActions({ token, state, me, canSign, packageKey }: { token: string; state: "before" | "open" | "closed"; me: Me; canSign: boolean; packageKey: string | null }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState("");

  async function send(event: FormEvent<HTMLFormElement>, action: string) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setError("");
    setSaved("");
    const f = new FormData(event.currentTarget);
    try {
      const response = await fetch("/api/fretgone/board-meeting/member", {
        method: "POST", headers: { "content-type": "application/json" },
        body: JSON.stringify({
          token, action, name: String(f.get("name") || ""), willingSigner: f.get("willingSigner") === "on",
          willingSecretary: f.get("willingSecretary") === "on", vote: f.get("vote"), managerChoice: f.get("managerChoice"), agree: f.get("agree") === "on",
        }),
      });
      if (!response.ok) throw new Error((await response.json()).error || "Please try again.");
      setSaved("Saved.");
      router.refresh();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Please try again.");
    } finally {
      setBusy(false);
    }
  }

  const row = { flexDirection: "row", gap: 8, alignItems: "center" } as const;
  return (
    <>
      {packageKey ? (
        <section className={styles.card}>
          <h2>Bank papers are ready</h2>
          <p>The resolution, minutes and secretary’s certificate are filled in from the meeting. Print them and take them to the bank with your ID, the bylaws and the EIN letter.</p>
          <div className={styles.actions}><a className={styles.primary} href={`/api/fretgone/bank-access/${packageKey}/pdf`}>Download PDF</a></div>
        </section>
      ) : null}
      {state !== "closed" ? (
        <form className={styles.card} onSubmit={(e) => send(e, "profile")}>
          <h2>About you</h2>
          <label>Your full name<input name="name" defaultValue={me.name} required minLength={2} maxLength={100} /></label>
          <p>What are you willing to do? Pick any, or none.</p>
          <div className={choice.grid}>
            <label className={choice.card}>
              <input type="checkbox" name="willingSigner" defaultChecked={me.willingSigner} />
              <span className={choice.icon}><PenLine size={20} aria-hidden="true" /></span>
              <span><span className={choice.title}>Bank signer</span><span className={choice.sub}>Sign checks and approve payments on the HOA’s bank account.</span></span>
              <span className={choice.check}><Check size={14} aria-hidden="true" /></span>
            </label>
            <label className={choice.card}>
              <input type="checkbox" name="willingSecretary" defaultChecked={me.willingSecretary} />
              <span className={choice.icon}><FileCheck2 size={20} aria-hidden="true" /></span>
              <span><span className={choice.title}>Secretary</span><span className={choice.sub}>Sign the certificate for the bank after the vote.</span></span>
              <span className={choice.check}><Check size={14} aria-hidden="true" /></span>
            </label>
          </div>
          <div className={styles.actions}><button className={styles.secondary} disabled={busy} type="submit">Save</button></div>
        </form>
      ) : null}
      {state === "open" ? (
        <form className={styles.card} onSubmit={(e) => send(e, "vote")}>
          <h2>Your vote (roll call)</h2>
          <p>Resolution: the directors who said they are willing become authorized signers on the association’s bank accounts.</p>
          <label style={row}><input type="radio" name="vote" value="yes" required defaultChecked={me.vote === "yes"} style={{ width: "auto" }} />Yes</label>
          <label style={row}><input type="radio" name="vote" value="no" defaultChecked={me.vote === "no"} style={{ width: "auto" }} />No</label>
          <p>The management company should:</p>
          <label style={row}><input type="radio" name="managerChoice" value="keep" defaultChecked style={{ width: "auto" }} />keep access, only as the board directs</label>
          <label style={row}><input type="radio" name="managerChoice" value="revoke" style={{ width: "auto" }} />lose its access to the accounts</label>
          <div className={styles.actions}><button className={styles.primary} disabled={busy} type="submit">Record my vote</button></div>
        </form>
      ) : null}
      {canSign ? (
        <form className={styles.card} onSubmit={(e) => send(e, "sign")}>
          <h2>Certify as secretary</h2>
          <label>Type your full name as your signature<input name="name" required minLength={2} maxLength={100} defaultValue={me.name} /></label>
          <label style={row}><input type="checkbox" name="agree" required style={{ width: "auto" }} />I certify that the board adopted this resolution at this meeting and the minutes are accurate.</label>
          <div className={styles.actions}><button className={styles.primary} disabled={busy} type="submit">Sign and create the bank papers</button></div>
        </form>
      ) : null}
      {error ? <p className={styles.error} role="alert">{error}</p> : null}
      {saved ? <p className={styles.muted}>{saved}</p> : null}
    </>
  );
}
