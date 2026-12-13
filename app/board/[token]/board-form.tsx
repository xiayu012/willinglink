"use client";

import { useState } from "react";
import type { BoardFormData, Company } from "@/lib/fretgone/emergency/board";
import styles from "./board.module.css";

const blank = (trade = ""): Company => ({ trade, name: "", phone: "", email: "" });
const filled = (c: Company) => Boolean(c.name || c.phone || c.email);
const digits = (x: string) => x.replace(/\D/g, "");

export function BoardForm({ token = "", planRef = "", form }: { token?: string; planRef?: string; form: BoardFormData | null }) {
  const [email, setEmail] = useState("");
  const [open, setOpen] = useState(true);
  const [rows, setRows] = useState<Company[]>(() => (form?.companies.length ? form.companies : [blank()]));
  const [community, setCommunity] = useState(form?.community ?? "");
  const [owners, setOwners] = useState("");
  const [ownerNote, setOwnerNote] = useState("");
  const [address, setAddress] = useState(form?.address ?? "");
  const [pasted, setPasted] = useState("");
  const [reading, setReading] = useState(false);
  const [note, setNote] = useState("");
  const [over, setOver] = useState(false);
  const [done, setDone] = useState<"" | "approve" | "no">("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  if (!open) return null;

  const close = () => {
    setOpen(false);
    window.history.replaceState(null, "", "/");
  };
  const set = (i: number, key: keyof Company, value: string) => setRows((r) => r.map((c, j) => (j === i ? { ...c, [key]: value } : c)));

  const read = async (input: { text?: string; file?: File }) => {
    if (!input.text?.trim() && !input.file) return;
    setNote("");
    if (input.file && input.file.size > 4_000_000) return setNote("That file is over 4 MB. Please paste the list instead.");
    setReading(true);
    const body = new FormData();
    if (planRef) body.set("ref", planRef);
    else body.set("token", token);
    if (input.text) body.set("text", input.text);
    if (input.file) body.set("file", input.file);
    const res = await fetch("/api/fretgone/emergency/board/read", { method: "POST", body }).catch(() => null);
    const data = res ? await res.json().catch(() => null) : null;
    setReading(false);
    if (!res?.ok) return setNote(data?.error === "unsupported" ? "We can't open that file type. Please paste the list instead." : "We couldn't read that. Please paste it or type it in.");
    const found = (data?.companies ?? []) as Company[];
    if (!found.length) return setNote("We didn't find a company with a phone number. Please type it in below.");
    setRows((r) => {
      const keep = r.filter((c) => filled(c) && !found.some((f) => digits(f.phone) === digits(c.phone)));
      return [...keep, ...found];
    });
    setPasted("");
    setNote(`We found ${found.length}. Please check them below and fix anything that's wrong.`);
  };

  const readOwners = async (input: { text?: string; file?: File }) => {
    if (!input.text?.trim() && !input.file) return;
    if (input.file && input.file.size > 4_000_000) return setOwnerNote("That file is over 4 MB. Please paste the list instead.");
    setOwnerNote("Reading your list…");
    const body = new FormData();
    body.set("kind", "owners");
    if (planRef) body.set("ref", planRef);
    else body.set("token", token);
    if (input.text) body.set("text", input.text);
    if (input.file) body.set("file", input.file);
    const res = await fetch("/api/fretgone/emergency/board/read", { method: "POST", body }).catch(() => null);
    const data = res?.ok ? await res.json().catch(() => null) : null;
    if (!data) return setOwnerNote("We couldn't read that. Please paste the list instead.");
    if (!data.count) return setOwnerNote("We didn't find a phone number or email in it. Please paste the list.");
    setOwners(data.text);
    setOwnerNote(`We found ${data.count} homes. Please check the list.`);
  };

  const submit = async (vote: "approve" | "no") => {
    setError("");
    const companies = rows.filter(filled);
    if (vote === "approve" && companies.some((c) => digits(c.phone).length < 7)) return setError("Please add a phone number for each company you list, or remove it.");
    if (vote === "approve" && !community.trim() && !address.trim()) return setError("Please add your community name or street address, so we know which building a caller means.");
    if (vote === "approve" && !owners.trim() && !form?.owners) return setError("Please add your homeowner list, so only your owners can call a repair.");
    if (planRef && !email.includes("@")) return setError("Please enter the email address this letter was sent to.");
    setBusy(true);
    const res = await fetch("/api/fretgone/emergency/board", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(planRef ? { ref: planRef, email, vote, community, address, companies, owners } : { token, vote, community, address, companies, owners }) }).catch(() => null);
    const failed = res && !res.ok ? await res.json().catch(() => null) : null;
    setBusy(false);
    if (failed?.error === "unknown_email") return setError("We don't have that address on this letter. Please use the one it was sent to.");
    if (!res?.ok) return setError("That didn't go through. Please try again, or just reply to our email.");
    setDone(vote);
  };

  return (
    <div className={styles.veil}>
      <div className={styles.panel} role="dialog" aria-modal="true" aria-label="Emergency repairs">
        <button type="button" className={styles.close} onClick={close} aria-label="Close">×</button>
        {!form ? (
          <p>This link is no longer valid. You can reply to our email instead.</p>
        ) : done ? (
          <>
            <h2>Thank you</h2>
            <p>{done === "approve" ? "We have your approval. We'll email the board when it's on." : "We noted your answer."}</p>
            <button type="button" className={styles.primary} onClick={close}>See what else we do</button>
          </>
        ) : (
          <>
            <h2>Emergency repairs{form.community ? ` at ${form.community}` : ""}</h2>
            <p>When something breaks, a homeowner reports it and the tool dispatches your repair company right away.</p>
            <fieldset className={styles.group}>
              <legend>Where is it?</legend>
              <input aria-label="Community name" placeholder="Community name" value={community} onChange={(e) => setCommunity(e.target.value)} />
              <input aria-label="Street address" placeholder="Street address" value={address} onChange={(e) => setAddress(e.target.value)} />
            </fieldset>
            {/* 拖文件或粘贴名单，AI 读出来填进下面的格子 */}
            <div
              className={`${styles.drop} ${over ? styles.dropOver : ""}`}
              onDragOver={(e) => { e.preventDefault(); setOver(true); }}
              onDragLeave={() => setOver(false)}
              onDrop={(e) => { e.preventDefault(); setOver(false); const file = e.dataTransfer.files[0]; read(file ? { file } : { text: e.dataTransfer.getData("text") }); }}
            >
              <strong>Have a vendor list?</strong>
              <p>Drop the file here or paste the text. Our AI reads it and fills in the boxes below for you to check. We don't keep the file.</p>
              <textarea aria-label="Paste your vendor list" rows={3} placeholder="Paste your list here" value={pasted} onChange={(e) => setPasted(e.target.value)} onPaste={(e) => { const file = e.clipboardData.files[0]; if (file) { e.preventDefault(); read({ file }); } }} />
              <div className={styles.dropActions}>
                <label className={styles.file}>
                  Choose a file
                  <input type="file" accept=".pdf,.xlsx,.xls,.csv,.docx,.txt,.png,.jpg,.jpeg" onChange={(e) => { const file = e.target.files?.[0]; if (file) read({ file }); e.target.value = ""; }} />
                </label>
                <button type="button" className={styles.read} disabled={reading || !pasted.trim()} onClick={() => read({ text: pasted })}>Read my list</button>
              </div>
              {(reading || note) && <p role="status">{reading ? "Reading your list…" : note}</p>}
            </div>
            {rows.map((c, i) => (
              <fieldset key={i} className={styles.group}>
                <legend>Company {i + 1}</legend>
                <input aria-label={`Company ${i + 1} type`} placeholder="What they fix (leave empty if everything)" value={c.trade} onChange={(e) => set(i, "trade", e.target.value)} />
                <input aria-label={`Company ${i + 1} name`} placeholder="Company name" value={c.name} onChange={(e) => set(i, "name", e.target.value)} />
                <input aria-label={`Company ${i + 1} phone`} type="tel" placeholder="24-hour phone" value={c.phone} onChange={(e) => set(i, "phone", e.target.value)} />
                <input aria-label={`Company ${i + 1} email`} type="email" placeholder="Email" value={c.email} onChange={(e) => set(i, "email", e.target.value)} />
                <button type="button" className={styles.remove} onClick={() => setRows((r) => r.filter((_, j) => j !== i))}>Remove</button>
              </fieldset>
            ))}
            <button type="button" className={styles.secondary} onClick={() => setRows((r) => [...r, blank()])}>+ Add another company</button>
            {planRef && (
              <fieldset className={styles.group}>
                <legend>Your email (where the letter reached you)</legend>
                <input aria-label="Your email" type="email" placeholder="you@example.com" value={email} onChange={(e) => setEmail(e.target.value)} />
              </fieldset>
            )}
            <div
              className={styles.drop}
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => { e.preventDefault(); const file = e.dataTransfer.files[0]; readOwners(file ? { file } : { text: e.dataTransfer.getData("text") }); }}
            >
              <strong>Homeowner list</strong>
              <p>Only numbers and emails on this list can send your repair company. Drop the file or paste it: unit, name, phone, email.</p>
              <textarea aria-label="Homeowner list" rows={5} placeholder={"3B, Ana Diaz, 415-555-0101, ana@example.com"} value={owners} onChange={(e) => setOwners(e.target.value)} />
              <div className={styles.dropActions}>
                <label className={styles.file}>
                  Choose a file
                  <input type="file" accept=".pdf,.xlsx,.xls,.csv,.docx,.txt,.png,.jpg,.jpeg" onChange={(e) => { const file = e.target.files?.[0]; if (file) readOwners({ file }); e.target.value = ""; }} />
                </label>
              </div>
              {ownerNote && <p role="status">{ownerNote}</p>}
              {!owners && form.owners > 0 && <p>{form.owners} contacts on file. Adding a new list replaces them.</p>}
            </div>
            {error && <p className={styles.error} role="alert">{error}</p>}
            <button type="button" className={styles.primary} disabled={busy || reading} onClick={() => submit("approve")}>Approve</button>
            <button type="button" className={styles.secondary} disabled={busy} onClick={() => submit("no")}>Not for us</button>
          </>
        )}
      </div>
    </div>
  );
}
