"use client";

import type { CourtForm } from "@/lib/fretgone/features/types";
import { AnswerText } from "./answer-text";
import { CourtForms } from "./court-forms";
import { EARLY, takeEarly } from "./brain-early";
import { HandOff } from "./hand-off";
import { ShareChat } from "./share-answer";
import { ArrowRight, Mic, Paperclip, Square, SquarePen, X } from "lucide-react";
import { Fragment, useEffect, useRef, useState } from "react";
import type { BrainState, Draft } from "@/lib/fretgone/brain/brain";
import type { BuildRef } from "@/lib/fretgone/brain/builds";
import { GuideLetters, OwnLetter } from "./guide-letters";
import { addBoxes, type Box, boxesOf, boxKey, type Edit, withBoxEdits } from "@/lib/fretgone/brain/letter-boxes";
import { MANIFESTS } from "@/lib/fretgone/features/defs";
import styles from "./home.module.css";
import { withLang } from "./owner-survey/zh";
import { stateNamed } from "@/lib/fretgone/brain/states";
import { featureById } from "@/lib/fretgone/features/registry";
import { MEETING_STATES } from "@/workers/gmail/special-meeting-states.mjs";
import { readAloud, useMic } from "./use-mic";

// 唯一的 AI 在网页上的样子：一段看得见来回的对话，它推荐时亮出按钮，写好的信出现在对话下面。
// 页面只管显示，说什么、推荐什么、问什么全由 AI 定（lib/fretgone/brain）。
type Line = { who: "you" | "ai"; text: string; /** 这段话里信的起止位置：下面有信框，气泡里不再整封重复。 */ fold?: [number, number]; /** 一条里有几封信的。 */ folds?: [number, number][]; /** AI 这一回查到的，摆在回话下面（chat-road.ts basis）。 */ basis?: { found: string; law: string } };
// 团队自己抽查用：?bare=1 带上测试标记。服务器只认团队 cookie，普通访客带了也无效。
const trial = () => {
  if (typeof window === "undefined") return {};
  const q = new URLSearchParams(window.location.search);
  return q.get("bare") === "1" ? { test: true, bare: true } : {};
};

type Saved = { lines: Line[]; state?: BrainState; offer?: string; cart?: { id: string; title: string; what: string; href?: string; zh?: { title: string; what: string } }[]; drafts: Draft[]; /** AI 自己写的信，每封一个框，从旧到新；edits 是他在框里改的（letter-boxes.ts）。own 是以前存下的样子，只有一封。 */ owns?: Box[]; own?: Box; edits?: Record<string, Edit>; /** 替他填好的法院表格。 */ forms?: CourtForm[]; /** 这一轮给了信或递了功能、他话里又认不出州：回话下面摆选州框。 */ askState?: boolean; /** 发出去还没拿到回话的那一句：页面切走、重装后凭 id 去取。 */ pending?: { id: string; q: string; at: number } };
const KEY = "fg-brain";
// 等的时候告诉人它在干什么（2026-12-21 实测：难题要查二三十秒，屏幕上只有三个点）。只写它真的正在做的事。
const DOING: Record<string, [string, string]> = {
  think: ["Thinking it through…", "正在想您这件事…"],
  read_feature: ["Checking what we can do for this…", "正在看我们能怎么帮您…"],
  recall_moves: ["Checking what we can do for this…", "正在看我们能怎么帮您…"],
  state_office: ["Checking whether a state office can help…", "正在查州里有没有部门能管…"],
  search_web: ["Looking up the law and the options…", "正在查法律和可行的办法…"],
  open_page: ["Reading the source itself…", "正在读原文…"],
  draft_letter: ["Writing your letter…", "正在写您的信…"],
  read_law: ["Reading the law…", "正在查法条…"],
  read_sample_documents: ["Reading what other associations' rules say…", "正在看别家小区的章程怎么写…"],
  set_reminder: ["Setting a reminder…", "正在记下提醒日子…"],
  fill_form: ["Filling in your forms…", "正在填您的表…"],
  photo_record: ["Setting up your photo record…", "正在开照片记录…"],
  ask_people: ["Getting it ready for the others…", "正在备好发给大家的那一份…"],
  invite_person: ["Preparing the invitation…", "正在备邀请…"],
  hold_owner_vote: ["Preparing the vote…", "正在备投票…"],
  call_board_meeting: ["Preparing the board meeting…", "正在备董事会会议…"],
  open_claim: ["Opening the claim…", "正在开这件索赔…"],
  writing: ["Putting it together and writing your letter…", "正在整理查到的、写您的信…"],
  look_again: ["Reading it all over once more…", "正在从头再看一遍…"],
  check_letter: ["Checking your letter…", "正在核对您的信…"],
};
const EMPTY: Saved = { lines: [], drafts: [] };

// 手机切走页面会被掐线、收掉（jimmy 2026-12-31：回来整段没了）。服务器照样答完，这里去取。
type Kept = { status: "done"; done: Reply; more?: Reply };
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Reply = Record<string, any>;
const newTurnId = () => Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, "0")).join("");
/** 服务器一轮最多三十分钟（api/open/brain maxDuration）。 */
const GIVE_UP = 31 * 60_000;
async function fetchTurn(id: string, at: number, stillWanted: () => boolean): Promise<Kept | undefined> {
  for (let missing = 0; stillWanted(); ) {
    const res = await fetch(`/api/open/brain-turn?id=${id}`, { cache: "no-store" }).catch(() => null);
    const got = res?.ok ? await res.json().catch(() => null) : null;
    if (got?.status === "done") return got as Kept;
    // 刚发出去就断的，服务器可能还没记上：连着几回都没有才算没收到。
    missing = got?.status === "none" ? missing + 1 : 0;
    if (missing >= 4 || Date.now() - at > GIVE_UP) return;
    await new Promise((done) => setTimeout(done, 3000));
  }
}

// 能传的文件。服务器一次请求最多收四兆多，手机照片先在浏览器里缩小。
type Picked = { name: string; type: string; data: string };
const ACCEPT = "image/*,application/pdf,text/plain";
const MAX_FILES = 4;
const MAX_SEND = 4_000_000; // base64 字符
const toBase64 = (blob: Blob) => new Promise<string>((resolve, reject) => {
  const r = new FileReader();
  r.onload = () => resolve(String(r.result).split(",")[1] ?? "");
  r.onerror = () => reject(r.error);
  r.readAsDataURL(blob);
});
async function shrink(file: File): Promise<Picked> {
  if (!file.type.startsWith("image/")) return { name: file.name, type: file.type || "application/pdf", data: await toBase64(file) };
  const img = await createImageBitmap(file);
  const scale = Math.min(1, 1800 / Math.max(img.width, img.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(img.width * scale);
  canvas.height = Math.round(img.height * scale);
  canvas.getContext("2d")?.drawImage(img, 0, 0, canvas.width, canvas.height);
  const blob = await new Promise<Blob | null>((done) => canvas.toBlob(done, "image/jpeg", 0.82));
  if (!blob) throw new Error("image");
  return { name: file.name.replace(/\.[^.]+$/, ".jpg"), type: "image/jpeg", data: await toBase64(blob) };
}

/** 车里的东西一轮一轮攒着，不设上限；同一样只占一行，办起来的撤掉。whole：服务器给的就是整车。 */
const cartAfter = (had: Saved["cart"], d: { offers?: Saved["cart"]; whole?: boolean; used?: string[] }): Saved["cart"] => {
  const now = d.offers ?? [], old = d.whole ? [] : had ?? [];
  return [...old.map((x) => now.find((y) => y.id === x.id) ?? x), ...now.filter((x) => !old.some((y) => y.id === x.id))].filter((x) => !d.used?.includes(x.id));
};
const saidBy = (lines: Line[]) => lines.filter((l) => l.who === "you").map((l) => l.text).join("\n");

// 购物车的 Start 直接打开那件功能的页面（2026-12-26：原来是替他发一句话，AI 再答一遍、放回同一张卡，绕圈）。
// 页面自己认的预填办法（use-prefill.ts）：存一份，页面已经挂着的再喊一声。
function openFeature(href: string, drafts: Draft[], said: string, home?: string) {
  const slug = /^\/(?:#)?([\w-]+?)(?:-preview)?$/.exec(href)?.[1];
  if (!slug) return;
  const known: Record<string, string> = {};
  for (const d of drafts) for (const k of ["state", "hoaName", "name", "home"]) { const v = d.values?.[k]; if (typeof v === "string" && v) known[k] = v; }
  try {
    for (const [k, at] of [["name", "fg.name"], ["home", "fg.unit"]]) { const v = localStorage.getItem(at); if (v && !known[k]) known[k] = v; }
  } catch {}
  if (home && !known.state) known.state = home;
  if (!Object.keys(known).length) return;
  try {
    const old = JSON.parse(sessionStorage.getItem(`fg-prefill:${slug}`) ?? "{}");
    const values = { ...old, ...known };
    sessionStorage.setItem(`fg-prefill:${slug}`, JSON.stringify(values));
    window.dispatchEvent(new CustomEvent("fg-prefill", { detail: { feature: slug, values } }));
  } catch {}
}

/** 弹层的关闭键跳到页面别处（#resolution）：关上后回到刚才点的那张卡。 */
function openHere(hash: string, from: HTMLElement) {
  const back = () => {
    if (window.location.hash === `#${hash}`) return;
    window.removeEventListener("hashchange", back);
    setTimeout(() => from.scrollIntoView({ block: "center" }), 50);
  };
  window.addEventListener("hashchange", back);
  window.location.hash = hash;
}

/** 气泡里的信折起来，换成一句“在下面的框里”；有几封的说是哪一封。 */
function folded(l: Line, zh: boolean): string {
  const all = l.folds ?? (l.fold ? [l.fold] : []);
  return [...all].sort((a, b) => b[0] - a[0]).reduce((text, [from, to]) => {
    const name = all.length > 1 ? /Subject:[ \t]*([^\n]+)/i.exec(l.text.slice(from, to))?.[1].trim() : "";
    const note = zh ? `（信${name ? `“${name}”` : ""}在下面的框里。）` : `(The letter ${name ? `“${name}” ` : ""}is in the box below.)`;
    return `${text.slice(0, from).replace(/(?:\s*^[ \t>]*-{3,}[ \t]*$)+\s*(?![\s\S])/m, "").trimEnd()}\n\n${note}\n\n${text.slice(to).replace(/^\s*(?:[ \t>]*-{3,}[ \t]*(?:\n|$)\s*)+/, "").trimStart()}`;
  }, l.text).trim();
}

/** 回话里去掉信（分享出去的不带信：信里有他的名字地址）。 */
function unlettered(l: Line): string {
  return [...(l.folds ?? (l.fold ? [l.fold] : []))].sort((a, b) => b[0] - a[0]).reduce((text, [from, to]) => `${text.slice(0, from).trimEnd()}\n\n${text.slice(to).trimStart()}`, l.text).replace(/\u2063/g, "").trim();
}

/** 查过的东西原样堆在横线下面，小字（jimmy 2026-12-31：可以很原始，不做任何处理）。长的在框里滑，不把信和按钮推远。 */
function Basis({ found, law, zh }: { found: string; law: string; zh: boolean }) {
  return (
    <section aria-label={zh ? "AI 查过的资料" : "What our AI looked up"} style={{ margin: "0 4px 18px", borderTop: "1px solid #a9c4d2", paddingTop: 8, fontSize: 12, lineHeight: 1.5, color: "#09364e" }}>
      <p style={{ margin: "0 0 4px", fontWeight: 700 }}>{zh ? "AI 查过的资料" : "What our AI looked up"}</p>
      <div tabIndex={0} style={{ maxHeight: 160, overflowY: "auto", whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}>{[found, law].filter(Boolean).join("\n\n")}</div>
    </section>
  );
}

const beacon = (step: string, detail?: string) => {
  const data = JSON.stringify({ flow: "ask_search", step, ref: "home", detail });
  if (!navigator.sendBeacon?.("/api/fretgone/event", new Blob([data], { type: "application/json" }))) {
    fetch("/api/fretgone/event", { method: "POST", headers: { "content-type": "application/json" }, body: data, keepalive: true }).catch(() => {});
  }
};
// 上一件事留给各功能页的答案：新开一段对话时清掉，免得填进新的事情里。
const clearPrefills = () => {
  try {
    for (const k of Object.keys(sessionStorage)) if (k.startsWith("fg-prefill:")) sessionStorage.removeItem(k);
  } catch {}
};

export function BrainChat() {
  const [chat, setChat] = useState<Saved>(EMPTY);
  const [live, setLive] = useState("");
  /** 两分钟还没好时先说的那一句，好了就撤。 */
  const [slow, setSlow] = useState("");
  const [busy, setBusy] = useState(false);
  // 购物车里点开看全文的那一项（手机界面检查 2026-12-24：英文说明三行后半句被截断）。
  const [wide, setWide] = useState("");
  const [doing, setDoing] = useState("");
  // 页面程序接手之前：发送键不能是灰的，按了要算数（见 brain-early.ts）。
  const [ready, setReady] = useState(false);
  const [sendNow, setSendNow] = useState("");
  const [failed, setFailed] = useState(false);
  const [text, setText] = useState("");
  const [files, setFiles] = useState<Picked[]>([]);
  const [fileNote, setFileNote] = useState("");
  const picker = useRef<HTMLInputElement>(null);
  const addFiles = async (list: FileList | File[] | null) => {
    const chosen = Array.from(list ?? []);
    if (!chosen.length) return;
    setFileNote("");
    let next = files;
    for (const f of chosen) {
      if (next.length >= MAX_FILES) { setFileNote(`Up to ${MAX_FILES} files at a time.`); break; }
      const got = await shrink(f).catch(() => null);
      if (!got) setFileNote(`We could not open ${f.name}. A photo, a PDF or a text file works.`);
      else if (next.reduce((n, x) => n + x.data.length, got.data.length) > MAX_SEND) setFileNote(`${f.name} is too large. Try a photo of the pages that matter.`);
      else next = [...next, got];
    }
    setFiles(next);
  };
  const input = useRef<HTMLTextAreaElement>(null);
  // 屏幕跟着回答走：发出去后让“正在想”那一行看得见，答完停在这次回话的第一行。他自己在滑就不抢。
  const thinking = useRef<HTMLSpanElement>(null);
  const answer = useRef<HTMLDivElement>(null);
  const follow = useRef(false);
  useEffect(() => {
    try {
      // 本机也存一份：他发完信过几天带着回音回来，接着出下一招（开发中的东西也靠它接上）。
      const s = JSON.parse(sessionStorage.getItem(KEY) ?? localStorage.getItem(KEY) ?? "null") as Saved | null;
      if (s?.lines) setChat(s);
      if (s?.pending) resume(s);
    } catch {}
    const early = takeEarly(input.current);
    if (early.text) setText(early.text);
    if (early.send) setSendNow(early.text);
    setReady(true);
  }, []);
  const turns = useRef(0);
  /** 最新的框里改动：等回话的时候他也可能在改。 */
  const late = useRef<Saved["edits"]>(undefined);
  const store = (next: Saved) => {
    try {
      sessionStorage.setItem(KEY, JSON.stringify(next));
      if (next.lines.length) localStorage.setItem(KEY, JSON.stringify(next));
      else localStorage.removeItem(KEY);
    } catch {}
    return next;
  };
  const keep = (next: Saved) => setChat(store(next));
  /** 服务器回话的最后一行，变成页面上要显示、要存的样子。 */
  const replied = (d: Reply, before: Saved, lines: Line[], spoken = ""): Saved => {
    const now: Box[] = d.owns ?? (d.own ? [d.own] : []), folds = now.flatMap((x) => (x.at ? [x.at] : []));
    const gave = Boolean(now.length || d.offers?.length || JSON.stringify(d.drafts ?? []) !== JSON.stringify(before.drafts));
    return { askState: gave && !stateNamed(saidBy(lines)).length && !(d.drafts as Draft[] | undefined)?.some((x) => x.values?.state), lines: [...lines, { who: "ai", text: d.text || spoken, ...(folds.length ? { folds } : {}), ...(d.basis ? { basis: d.basis } : {}) }], state: d.state, offer: d.offer, cart: cartAfter(before.cart, d), drafts: d.drafts, owns: addBoxes(boxesOf(before), now, late.current), edits: late.current, forms: d.forms ?? before.forms };
  };
  /** 回话之后补的那一句。他这会儿又说了话、或清掉了对话，就不往上接了。 */
  const addMore = (d: Reply, was: Saved) => setChat((now) => (now.state === was.state && now.lines.length === was.lines.length ? store({ ...now, state: d.state, lines: [...now.lines, { who: "ai", text: d.text }] }) : now));
  /** 页面重装时还有一句没拿到回话：接着等；服务器根本没收到的，字放回输入框。 */
  const resume = async (saved: Saved) => {
    const { pending, ...was } = saved;
    if (!pending) return;
    const turn = ++turns.current;
    follow.current = true;
    setBusy(true);
    const got = await fetchTurn(pending.id, pending.at, () => turns.current === turn);
    if (turns.current !== turn) return;
    if (got) {
      const shown = replied(got.done, { ...was, edits: late.current }, saved.lines);
      keep(shown);
      if (got.more?.text) addMore(got.more, shown);
    } else {
      follow.current = false;
      keep({ ...was, lines: was.lines.slice(0, -1) });
      setText((typed) => typed || pending.q);
      setFailed(true);
    }
    setBusy(false);
  };
  const say = async (words: string, spokenAloud = false, ready?: BuildRef) => {
    const q = words.trim();
    // 开发好了的那一轮不是他说的话：不带他正在打的字和文件。
    const sending = ready ? [] : files;
    if ((!q && !sending.length && !ready) || busy) return;
    const before = chat;
    const turn = ++turns.current;
    // 回话到了就算这一轮完了；流还开着，可能再来补的一句。
    let finished = false;
    if (!before.lines.length) clearPrefills();
    if (!ready) beacon(before.lines.length ? "answer" : "submit");
    const lines: Line[] = ready ? before.lines : [...before.lines, { who: "you", text: [q, ...sending.map((f) => `Attached: ${f.name}`)].filter(Boolean).join("\n") }];
    follow.current = true;
    setBusy(true);
    setFailed(false);
    if (!ready) {
      setText("");
      setFiles([]);
      setFileNote("");
    }
    setLive("");
    setSlow("");
    setDoing("");
    // 发出去的这一刻就存下：页面被手机收掉再打开，他的话还在。
    const id = ready ? "" : newTurnId(), at = Date.now();
    const asked: Saved = { ...before, lines, offer: undefined, pending: id ? { id, q, at } : undefined };
    setChat(id ? store(asked) : asked);
    // 服务器明说没答成（拒收、出错），不用再去取。
    let refused = false;
    let shown: Saved | undefined;
    // 切走再回来，线可能死了却不报错：网页每十五秒该来一行，四十秒没动静就掐掉改去取。
    const line = new AbortController();
    let heard = at;
    const watch = id ? setInterval(() => { if (!document.hidden && Date.now() - heard > 40_000) line.abort(); }, 5000) : undefined;
    try {
      const res = await fetch("/api/open/brain", { method: "POST", signal: line.signal, headers: { "content-type": "application/json" }, body: JSON.stringify({ text: q, state: withBoxEdits(before.state, before.edits), files: sending, ready, more: true, ...(id ? { turn: id } : {}), ...trial() }) });
      if (!res.ok || !res.body) {
        refused = res.status < 500;
        throw new Error(String(res.status));
      }
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let rest = "";
      let spoken = "";
      for (;;) {
        const { done, value } = await reader.read();
        heard = Date.now();
        rest += done ? decoder.decode() : decoder.decode(value, { stream: true });
        const rows = rest.split("\n");
        rest = rows.pop() ?? "";
        for (const row of rows) {
          if (!row) continue;
          const d = JSON.parse(row);
          if (d.t === "text") {
            spoken += d.piece;
            setLive(spoken);
            setDoing("");
          } else if (d.t === "doing") {
            setDoing(String(d.tool ?? ""));
          } else if (d.t === "wait") {
            setSlow(String(d.text ?? ""));
          } else if (d.t === "done") {
            finished = true;
            if (spokenAloud) readAloud(d.text || spoken);
            shown = replied(d, before, lines, spoken);
            keep(shown);
            setLive("");
            setBusy(false);
          } else if (d.t === "more" && d.text && shown && turns.current === turn) {
            addMore(d, shown);
          } else if (d.t === "failed") {
            refused = true;
          }
        }
        if (done) break;
      }
      if (!finished) throw new Error("unfinished");
    } catch {
      // 回话已经到手、后面那一段断了，不算没答成。
      if (finished) return;
      // 线断了（多半是他切走了）：服务器还在答，去把这一句取回来。
      if (id && !refused) {
        setLive("");
        const got = await fetchTurn(id, at, () => turns.current === turn);
        if (turns.current !== turn) return;
        if (got) {
          const back = replied(got.done, before, lines);
          keep(back);
          if (spokenAloud) readAloud(String(got.done.text ?? ""));
          if (got.more?.text) addMore(got.more, back);
          return;
        }
      }
      // 没答成：原来的对话不动，他的话放回输入框，再按一次就行。
      follow.current = false;
      keep({ ...before, edits: late.current });
      if (!ready) {
        setText((typed) => typed || q);
        setFiles(sending);
        setFailed(true);
      }
    } finally {
      clearInterval(watch);
      // 他已经开始下一轮了，就别动下一轮的样子。
      if (turns.current === turn) {
        setLive("");
        setBusy(false);
        input.current?.focus({ preventScroll: true });
      }
    }
  };
  // 有东西在开发：页面开着就每半分钟看一次，好了（或没成）让 AI 自己开口。
  const waiting = chat.state?.builds?.filter((b) => !b.told) ?? [];
  useEffect(() => {
    if (!sendNow || busy) return;
    setSendNow("");
    say(sendNow);
  }, [sendNow, busy]);
  const pending = waiting.map((b) => b.id).join();
  const speak = useRef(say);
  speak.current = say;
  const refs = useRef(waiting);
  refs.current = waiting;
  useEffect(() => {
    if (!pending || busy) return;
    let stop = false;
    // 几件一起做时，先好的先说。
    const look = async () => {
      for (const b of refs.current) {
        const res = await fetch(`/api/open/brain-build?id=${b.id}&key=${b.key}&at=${b.at}`).catch(() => null);
        const got = res?.ok ? await res.json() : null;
        if (stop) return;
        if (got?.status && got.status !== "writing") {
          stop = true;
          speak.current("", false, b);
          return;
        }
      }
    };
    look();
    const timer = setInterval(look, 30_000);
    return () => {
      stop = true;
      clearInterval(timer);
    };
  }, [pending, busy]);
  // 事后发现说错了：我们会补一条更正。打开页面、切回来、和聊完后的一段时间里来取（见 api/open/brain-note）。
  const talked = chat.lines.length > 0;
  const now = useRef(chat);
  now.current = chat;
  late.current = chat.edits;
  // 他在信框里改了字：记在这段对话里，下一句话带上去。写进浏览器的那一份歇一会儿再存，不必每打一个字存一次。
  const working = useRef(busy);
  working.current = busy;
  const saving = useRef<ReturnType<typeof setTimeout>>(undefined);
  const edited = (box: Box, edit: Edit) => {
    setChat((c) => ({ ...c, edits: { ...c.edits, [boxKey(box)]: edit } }));
    clearTimeout(saving.current);
    saving.current = setTimeout(() => { if (!working.current) store(now.current); }, 400);
  };
  useEffect(() => {
    if (!talked || busy) return;
    let stop = false;
    let left = 40;
    const look = async () => {
      if (document.hidden) return;
      const res = await fetch("/api/open/brain-note").catch(() => null);
      const got = res?.ok ? ((await res.json().catch(() => null)) as { notes?: { id: number; text: string }[] } | null) : null;
      if (stop || !got?.notes?.length) return;
      const c = now.current;
      keep({
        ...c,
        lines: [...c.lines, ...got.notes.map((n) => ({ who: "ai" as const, text: n.text }))],
        // 也告诉正在聊的 AI：它自己更正过这句话，后面别再照错的说。
        state: c.state && { ...c.state, messages: [...c.state.messages, ...got.notes.map((n) => ({ role: "assistant" as const, content: n.text }))] },
      });
      fetch("/api/open/brain-note", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ told: got.notes.map((n) => n.id) }), keepalive: true }).catch(() => {});
    };
    look();
    const timer = setInterval(() => (left-- > 0 ? look() : clearInterval(timer)), 45_000);
    document.addEventListener("visibilitychange", look);
    return () => {
      stop = true;
      clearInterval(timer);
      document.removeEventListener("visibilitychange", look);
    };
  }, [talked, busy]);
  const mic = useMic(input, setText);
  const send = () => say(text, mic.take());
  // 界面语言按用户第一句话定，整场不变（2026-12-24 手机界面检查：中文对话到后几轮按钮突然变英文）。只传了文件没打字的不算一句。
  const first = chat.lines.find((l) => l.who === "you" && l.text.replace(/^Attached: .*$/gm, "").trim());
  const zh = /[\u4e00-\u9fff]/.test(first?.text ?? "");
  useEffect(() => {
    if (!follow.current) return;
    const mine = () => { follow.current = false; };
    window.addEventListener("touchmove", mine, { passive: true });
    window.addEventListener("wheel", mine, { passive: true });
    // 等信和购物车收放完、页面高度定了再滚（原来第二次回答停在页脚：页面变短，滚动位置没动）。
    const timer = setTimeout(() => {
      if (!follow.current) return;
      if (busy) thinking.current?.scrollIntoView({ block: "center", behavior: "smooth" });
      else {
        answer.current?.scrollIntoView({ block: "start", behavior: "smooth" });
        follow.current = false;
      }
    }, 120);
    return () => {
      clearTimeout(timer);
      // 发出去到答完之间的监听要一直在。
      if (!follow.current) {
        window.removeEventListener("touchmove", mine);
        window.removeEventListener("wheel", mine);
      }
    };
  }, [busy]);
  const named = stateNamed(saidBy(chat.lines));
  const home = named.length === 1 ? (MEETING_STATES as readonly string[]).find((n) => n.toLowerCase() === named[0]) : undefined;
  const letters = chat.drafts.map((d) => ({ id: d.id, title: d.title, href: d.href, values: d.values, lawNote: d.lawNote, alsoAsk: d.alsoAsk }));
  // 这一轮信没变（只是在追问）就把信收成一行，新问题才看得见；信新写好或改了就展开。
  const lettersKey = JSON.stringify(letters);
  const [fresh, setFresh] = useState(true);
  // 回答里的信先收成一行，点了才开（2026-12-27：没要信的人别被一大封信糊脸）。回答数据里没有“他要过信”的可靠标记，一律收起。信换了就重新收起。
  const written = letters.filter((d) => {
    const m = MANIFESTS.find((x) => x.id === d.id);
    if (!m) return false;
    const answers = { ...m.defaults, ...d.values };
    const gate = m.fields.find((f) => f.kind === "state" && ((f.required && (!f.requiredWhen || f.requiredWhen(answers))) || f.gate));
    return !(gate && !answers[gate.key]) && Boolean(m.letter(answers) || d.lawNote);
  });
  const others = letters.filter((d) => !MANIFESTS.some((x) => x.id === d.id));
  const owns = boxesOf(chat);
  const letterKey = JSON.stringify([written, owns.map((x) => [boxKey(x), x.body])]);
  const [opened, setOpened] = useState("");
  const last = useRef({ key: lettersKey, lines: chat.lines.length });
  useEffect(() => {
    if (busy || chat.lines.length === last.current.lines) return;
    setFresh(lettersKey !== last.current.key);
    last.current = { key: lettersKey, lines: chat.lines.length };
  }, [busy, chat.lines.length, lettersKey]);
  // 能转给本人的那一封（最新的 AI 写的信，带上他在框里改过的字），和查到的经过、法条。
  const handing = owns.at(-1), handEdit = handing ? chat.edits?.[boxKey(handing)] : undefined, basis = chat.lines.findLast((l) => l.basis?.found)?.basis;
  const shareable = chat.lines.some((l) => l.who === "you") && chat.lines.some((l) => l.who === "ai");
  return (
    <div className={styles.askSearch} data-talking={chat.lines.length > 0 || busy ? "" : undefined}>
      {/* 有了回答就能分享整段聊天。 */}
      {shareable && (
        <>
          {!busy && <ShareChat zh={zh} chat={chat.lines.map((l) => `${l.who === "you" ? (zh ? "问" : "Question") : "FretGone AI"}:\n${unlettered(l)}`).join("\n\n")} law={basis?.law ?? ""} />}
        </>
      )}
      <div role="log" aria-label="Conversation">
        {chat.lines.map((l, i) =>
          l.who === "ai" ? (
            <Fragment key={i}>
              <div ref={i === chat.lines.length - 1 ? answer : undefined} className={styles.askGuide} style={{ scrollMarginTop: 84 }}>
                <span className={styles.askGuideMark} aria-hidden="true">AI</span>
                <AnswerText text={folded(l, zh)} />
              </div>
              {l.basis && <Basis {...l.basis} zh={zh} />}
            </Fragment>
          ) : (
            <p key={i} style={{ whiteSpace: "pre-line", margin: "0 4px 12px auto", width: "fit-content", maxWidth: "calc(100% - 32px)", boxSizing: "border-box", padding: "11px 16px", borderRadius: "20px 20px 6px 20px", background: "#e2ebf1", color: "#1f2d38", fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "PingFang SC", "Microsoft YaHei", Helvetica, Arial, sans-serif', fontSize: 16, lineHeight: 1.6, overflowWrap: "anywhere" }}>{l.text}</p>
          ),
        )}
        {busy && slow && <div className={styles.askGuide}><span className={styles.askGuideMark} aria-hidden="true">AI</span><p role="status">{slow}</p></div>}
        {busy && (
          <div className={styles.askGuide}>
            <span className={styles.askGuideMark} data-busy="" aria-hidden="true">AI</span>
            <div>
              {live && <AnswerText text={live} />}
              {(doing || !live) && <span ref={thinking} role="status" style={{ display: "block", marginTop: live ? 10 : 0, opacity: 0.7 }}>{(DOING[doing] ?? DOING.think)[zh ? 1 : 0]}</span>}
            </div>
          </div>
        )}
      </div>
      {/* 不知道是哪个州：代码在回话下面问，选了当他说了一句。 */}
      {chat.askState && !busy && !named.length && (
        <label style={{ display: "block", margin: "0 0 16px", fontSize: 15, lineHeight: 1.45 }}>
          {zh ? "您的小区在哪个州？" : "Which state is the community in?"}
          <select className={styles.idrTo} style={{ display: "block", width: "100%", boxSizing: "border-box", minHeight: 44, marginTop: 6, fontSize: 16 }} value="" onChange={(e) => { const v = e.target.value; if (v) say(zh ? `我在 ${v} 州。` : `I am in ${v}.`); }}>
            <option value="">{zh ? "选一个州" : "Choose a state"}</option>
            {(MEETING_STATES as readonly string[]).map((n) => <option key={n} value={n}>{n}</option>)}
          </select>
        </label>
      )}
      {/* 信紧跟在回话下面，购物车排在信后面（2026-12-26 手机挑刺：说“信在下面的框里”，中间却隔着购物车）。 */}
      <div style={letters.length || owns.length ? { marginBottom: 20 } : undefined}>
        {Boolean(written.length || owns.length) && (
          <details className={`${styles.idrDraftWrap} ${styles.letterCard}`} open={opened === letterKey} onToggle={(e) => { if (e.target === e.currentTarget) setOpened(e.currentTarget.open ? letterKey : ""); }}>
            <summary style={{ minHeight: 48, display: "flex", alignItems: "center", cursor: "pointer", fontWeight: 700, fontSize: 16 }}>{zh ? "信写好了，点开看。" : written.length + owns.length > 1 ? "The letters are written. Open them." : "The letter is written. Open it."}</summary>
            <GuideLetters home={home} zh={zh} items={written} onOpen={(id) => beacon("chat_letter", id)} />
            {owns.map((x, i) => <OwnLetter key={`${boxKey(x)} ${x.body}`} zh={zh} {...x} edit={chat.edits?.[boxKey(x)]} onEdit={(e) => edited(x, e)} many={owns.length > 1} fresh={i === owns.length - 1} onOpen={() => beacon("chat_letter", "own")} />)}
          </details>
        )}
        <GuideLetters home={home} zh={zh} fresh={fresh && !written.length} items={others} onOpen={(id) => beacon("chat_letter", id)} />
        {handing && !busy && <HandOff zh={zh} letter={{ subject: handEdit?.subject ?? handing.subject, body: handEdit?.text ?? handing.body, to: handEdit?.to ?? "" }} matter={basis?.found ?? chat.state?.point ?? ""} law={basis?.law ?? ""} />}
      </div>
      {/* AI 自己填好的法院表格：在他浏览器里生成，不经过我们。 */}
      {Boolean(chat.forms?.length) && !busy && <div style={{ marginBottom: 20 }}><CourtForms forms={chat.forms ?? []} blanks={[]} zh={zh} onRest={(page, from) => {
        // 功能页认的就是这几格（use-prefill.ts）：带着已经知道的打开，补齐了在那一页重新生成。
        const href = featureById(page.id)?.href;
        if (!href) return;
        try {
          sessionStorage.setItem(`fg-prefill:${page.id}`, JSON.stringify(page.values));
          window.dispatchEvent(new CustomEvent("fg-prefill", { detail: { feature: page.id, values: page.values } }));
        } catch {}
        if (href.startsWith("/#") && window.location.pathname === "/") openHere(href.slice(2), from);
        else window.location.href = withLang(href, zh);
      }} /></div>}
      {/* 购物车（2026-12-21 jimmy：“我没有看到购物车呀”）：要一眼认得出是购物车——有名字、有件数，一样一行。 */}
      {(() => {
        const items = busy ? [] : (chat.cart ?? []).filter((x) => !chat.drafts?.some((d) => d.id === x.id));
        return items.length > 0 && (
          <section aria-label={zh ? "购物车" : "Your cart"} style={{ margin: "0 0 20px", border: "2px solid var(--teal)", borderRadius: 16, background: "#fff", overflow: "hidden" }}>
            <header style={{ padding: "8px 14px", background: "var(--teal)", color: "#fff", fontSize: 14, fontWeight: 600 }}>🛒 {zh ? `购物车 · ${items.length} 样` : `Your cart · ${items.length}`}</header>
            {items.map((x, i) => (
              <div key={x.id} style={{ display: "flex", gap: 12, alignItems: "center", padding: "8px 14px", borderTop: i ? "1px solid #dee8ee" : 0 }}>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <strong style={{ display: "block", fontSize: 15, lineHeight: 1.35 }}>{(zh && x.zh?.title) || x.title}</strong>
                  {/* 手机上说明最多三行、14 号字、颜色加深（2026-12-23/24 手机界面检查：九行占半屏；两行又小又淡读不全）。 */}
                  <span onClick={() => setWide(wide === x.id ? "" : x.id)} style={wide === x.id || items.length === 1 ? { display: "block", fontSize: 14, lineHeight: 1.45, opacity: 0.85 } : { display: "-webkit-box", WebkitLineClamp: 3, WebkitBoxOrient: "vertical", overflow: "hidden", fontSize: 14, lineHeight: 1.45, opacity: 0.85 }}>{(zh && x.zh?.what) || x.what}</span>
                  {items.length > 1 && ((zh && x.zh?.what) || x.what).length > (zh && x.zh?.what ? 48 : 90) && <button type="button" aria-expanded={wide === x.id} onClick={() => setWide(wide === x.id ? "" : x.id)} style={{ minHeight: 44, minWidth: 60, padding: 0, textAlign: "left", border: 0, background: "none", color: "var(--teal)", fontSize: 14, textDecoration: "underline" }}>{wide === x.id ? (zh ? "收起" : "Less") : (zh ? "看全部" : "More")}</button>}
                </div>
                {(() => {
                  // 服务器带了预填好网址的（问每一户）开新页；其余开这件功能自己的页面，同一个标签页，预填的答案才带得过去。
                  const href = x.href ?? featureById(x.id)?.href;
                  const look = { flex: "none", minHeight: 44, padding: "8px 16px", display: "inline-flex", alignItems: "center", textDecoration: "none", border: 0, borderRadius: 999, background: "var(--teal)", color: "#fff", fontSize: 14 };
                  if (!href) return <button type="button" onClick={() => say(zh ? `好，加上：${x.zh?.title ?? x.title}` : `Yes, please: ${x.title}`)} style={look}>{zh ? "开始" : "Start"}</button>;
                  return <a href={withLang(href, zh)} {...(x.href ? { target: "_blank", rel: "noopener" } : {})} style={look} onClick={(e) => {
                    beacon("cart_start", x.id);
                    if (x.href) return;
                    openFeature(href, chat.drafts, saidBy(chat.lines), home);
                    // 首页上的弹层只换 # 后面：整页不重新装，对话原样在。
                    if (href.startsWith("/#") && window.location.pathname === "/") { e.preventDefault(); openHere(href.slice(2), e.currentTarget); }
                  }}>{zh ? "开始" : "Start"}</a>;
                })()}
              </div>
            ))}
          </section>
        );
      })()}
      {(files.length > 0 || fileNote) && (
        <div className={styles.askChips}>
          {files.map((f, i) => (
            <button key={`${f.name}-${i}`} type="button" aria-label={`Remove ${f.name}`} onClick={() => setFiles(files.filter((_, n) => n !== i))}>
              {f.name} <X size={14} aria-hidden="true" />
            </button>
          ))}
          {fileNote && <p className={styles.askSearchHint}>{fileNote}</p>}
        </div>
      )}
      <script dangerouslySetInnerHTML={{ __html: EARLY }} />
      <form
        className={`${styles.askSearchBox} ${styles.askCompose}`}
        data-guide=""
        style={{ borderRadius: 28 }}
        onSubmit={(e) => {
          e.preventDefault();
          send();
        }}
      >
        <input ref={picker} type="file" accept={ACCEPT} multiple hidden onChange={(e) => { addFiles(e.target.files).finally(() => { e.target.value = ""; }); }} />
        <button type="button" aria-label="Attach a photo or a file" onClick={() => picker.current?.click()} disabled={busy} style={{ padding: 13, background: "transparent", color: "var(--teal)" }}>
          <Paperclip size={20} aria-hidden="true" />
        </button>
        <textarea
          ref={input}
          onPaste={(e) => { if (e.clipboardData.files.length) { e.preventDefault(); addFiles(e.clipboardData.files); } }}
          rows={1}
          value={text}
          onChange={(e) => { mic.stop(); setText(e.target.value); }}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
              e.preventDefault();
              send();
            }
          }}
          placeholder={mic.listening ? (zh ? "正在听…" : "Listening…") : chat.lines.length ? (zh ? "写消息" : "Message") : "What is going on with your HOA?"}
          data-brain-input=""
          aria-label="Talk to our AI assistant"
          // width 100%：按内容定大小的输入框在手机上会缩成一条窄竖列，一行六七个字（2026-12-24 手机界面检查）。
          style={{ flex: 1, minWidth: 0, width: "100%", border: 0, background: "transparent", font: "inherit", fontSize: 16, padding: "12px 4px", resize: "none", outline: "none", fieldSizing: "content", maxHeight: 180 } as React.CSSProperties}
        />
        {mic.can && (
          <button type="button" data-mic="" aria-label={mic.listening ? "Stop listening" : "Talk instead of typing"} onClick={mic.toggle} disabled={busy} style={{ padding: 13, background: mic.listening ? "#b3261e" : "transparent", color: mic.listening ? "#fff" : "var(--teal)" }}>
            {mic.listening ? <Square size={20} aria-hidden="true" /> : <Mic size={20} aria-hidden="true" />}
          </button>
        )}
        <button type="submit" aria-label="Send" disabled={(ready && !text.trim() && !files.length) || busy} style={{ flex: "none", whiteSpace: "nowrap", ...(ready ? {} : { opacity: 0.6 }) }}>
          {busy ? "…" : <span className={styles.sendText}>{chat.lines.length ? (zh ? "发送" : "Send") : zh ? "搜索" : "Search"}</span>} <ArrowRight size={20} aria-hidden="true" />
        </button>
      </form>
      {chat.lines.length > 0 && !busy && (
        <div className={styles.askGuideLinks}>
          <button type="button" onClick={() => { keep(EMPTY); setFailed(false); }}><SquarePen size={18} aria-hidden="true" />{zh ? "新对话" : "New chat"}</button>
        </div>
      )}
      {failed && <p className={styles.askSearchHint}>Our AI assistant cannot answer right now. What you wrote is still here, so you can try again.</p>}
    </div>
  );
}
