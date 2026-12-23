"use client";

import { type FormEvent, useCallback, useEffect, useRef, useState } from "react";
import styles from "./camera.module.css";

type Shot = { url: string; base64: string };
const LONG_SIDE = 1920;

/** 画到画布上再导出：缩到合适大小，顺带去掉照片里的定位信息。 */
function toShot(source: CanvasImageSource, w: number, h: number): Shot | null {
  const scale = Math.min(1, LONG_SIDE / Math.max(w, h));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(w * scale);
  canvas.height = Math.round(h * scale);
  const ctx = canvas.getContext("2d");
  if (!ctx || !canvas.width || !canvas.height) return null;
  ctx.drawImage(source, 0, 0, canvas.width, canvas.height);
  const url = canvas.toDataURL("image/jpeg", 0.85);
  return { url, base64: url.slice(url.indexOf(",") + 1) };
}

export function CaseCamera({ k, title, about, place, role, closed, asker = "", harass = false }: { asker?: string; harass?: boolean; k: string; title: string; about: string; place: string; role: string; closed: boolean }) {
  const court = role === "asker" || role === "witness"; // 给法院用的证据，不给董事会，也不送去给 AI 看
  const video = useRef<HTMLVideoElement>(null);
  const stream = useRef<MediaStream | null>(null);
  const [camera, setCamera] = useState<"starting" | "live" | "none">("starting");
  const [shot, setShot] = useState<Shot | null>(null);
  const [state, setState] = useState<"" | "sending" | "sent" | "failed">("");
  const [error, setError] = useState("");
  const [sentId, setSentId] = useState("");
  const [noted, setNoted] = useState("");

  const stop = useCallback(() => {
    for (const t of stream.current?.getTracks() ?? []) t.stop();
    stream.current = null;
  }, []);
  const start = useCallback(async () => {
    setCamera("starting");
    try {
      const s = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: "environment" }, width: { ideal: 1920 }, height: { ideal: 1080 } }, audio: false });
      stop();
      stream.current = s;
      if (!video.current) { stop(); return; }
      video.current.srcObject = s;
      await video.current.play().catch(() => {});
      setCamera("live");
    } catch {
      // 不给权限或没有实时取景：退回手机自带相机。
      setCamera("none");
    }
  }, [stop]);
  useEffect(() => {
    if (closed) return;
    void start();
    return stop;
  }, [closed, start, stop]);

  const send = useCallback(async (s: Shot) => {
    setShot(s);
    setState("sending");
    setError("");
    try {
      const res = await fetch("/api/fretgone/violation/photo", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ key: k, image: s.base64, mime: "image/jpeg" }) });
      const x = (await res.json().catch(() => ({}))) as { error?: string; id?: string };
      if (!res.ok) throw new Error(x.error);
      setSentId(x.id ?? "");
      setNoted("");
      setState("sent");
      stop();
    } catch (e) {
      setError((e instanceof Error && e.message) || "The photo could not be sent.");
      setState("failed");
    }
  }, [k, stop]);

  const press = () => {
    const v = video.current;
    if (!v || v.readyState < 2) return;
    const s = toShot(v, v.videoWidth, v.videoHeight);
    if (s) void send(s);
  };
  const pick = async (file: File | undefined) => {
    if (!file) return;
    const url = URL.createObjectURL(file);
    try {
      const img = new Image();
      img.src = url;
      await img.decode();
      const s = toShot(img, img.naturalWidth, img.naturalHeight);
      if (s) void send(s);
    } catch {
      setState("failed");
      setError("That file could not be opened as a photo.");
    } finally {
      URL.revokeObjectURL(url);
    }
  };
  // 说明在照片存好以后才写：先保住照片，不让打字拖住。
  const describe = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const text = String(new FormData(e.currentTarget).get("text") ?? "");
    setNoted("Saving");
    try {
      const res = await fetch("/api/fretgone/violation/act", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ key: k, action: "caption", id: sentId, text }) });
      setNoted(res.ok ? "Saved with the photo." : "That did not save. Please try again.");
    } catch {
      setNoted("That did not save. Please try again.");
    }
  };
  const again = () => { setShot(null); setState(""); setError(""); void start(); };

  if (closed) return <main className={styles.done}><h1>This matter is closed</h1><p>No photo is needed. Thank you.</p></main>;
  if (state === "sent") {
    return (
      <main className={styles.done}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {shot && <img src={shot.url} alt="What you sent" />}
        <h1>{!court ? "Sent to the board" : role === "asker" ? "Saved in your evidence book" : `Sent to ${asker}`}</h1>
        <p>{role === "asker" ? "The time is saved with it. Keep the original on your phone." : role === "witness" ? "Thank you. You can also write what you saw." : role === "owner" ? "The board will look at it and write to you. You can close this page." : role === "neighbor" ? "Thank you. Only the board can see who sent it. You can close this page." : "It is on the case page now."}</p>
        {court && sentId && (
          <form className={styles.note} onSubmit={describe}>
            <label>{harass ? "Where and when did you find it, and what does it say?" : "Where and when was this, and what does it show?"}<textarea name="text" rows={3} maxLength={500} required /></label>
            <button type="submit" disabled={noted === "Saving"}>Save this with the photo</button>
            <p role="status">{noted}</p>
          </form>
        )}
        <div className={styles.row}>
          <button type="button" onClick={again}>Take another</button>
          {role !== "neighbor" && <a href={`/violation/${encodeURIComponent(k)}`}>{role === "witness" ? "Write what I saw" : role === "asker" ? "Open my evidence book" : "Open the case page"}</a>}
        </div>
      </main>
    );
  }
  return (
    <main className={styles.camera}>
      <header>
        <h1>{title}</h1>
        <p>{[place, about].filter(Boolean).join(": ")}</p>
      </header>
      <div className={styles.view}>
        {/* eslint-disable-next-line jsx-a11y/media-has-caption */}
        <video ref={video} autoPlay muted playsInline aria-label="Camera" hidden={camera === "none" || Boolean(shot)} />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {shot && <img src={shot.url} alt="The photo being sent" />}
        {camera === "none" && !shot && (
          <label className={styles.big}>
            Open the camera
            <input type="file" accept="image/*" capture="environment" onChange={(e) => void pick(e.target.files?.[0])} />
          </label>
        )}
        {state === "sending" && <p role="status" className={styles.over}>Sending</p>}
        {state === "failed" && (
          <div role="alert" className={styles.over}>
            <p>{error}</p>
            <div className={styles.row}>
              {shot && <button type="button" onClick={() => void send(shot)}>Try again</button>}
              <button type="button" onClick={again}>Retake</button>
            </div>
          </div>
        )}
      </div>
      <footer>
        {camera !== "none" && <button type="button" className={styles.shutter} onClick={press} disabled={camera !== "live" || Boolean(shot)} aria-label="Take the photo and send it" />}
        <label className={styles.file}>
          Send a photo or screenshot I already have
          <input type="file" accept="image/*" onChange={(e) => void pick(e.target.files?.[0])} />
        </label>
        {court ? <p>One tap takes the photo and {role === "asker" ? "saves it in your evidence book" : `sends it to ${asker}, who may give it to ${harass ? "the police and the court" : "a lawyer, the court and the association"}`}. Leave out faces and the inside of homes, and stay where you are normally allowed to be.</p> : (
          <p>One tap takes the photo and sends it to the board, which keeps it with this matter. {role === "owner" ? "" : "Leave out people and the inside of homes. "}Our AI assistant, Google Gemini, also looks at it. Google&apos;s free tier may use submitted content to improve its services.</p>
        )}
      </footer>
    </main>
  );
}
