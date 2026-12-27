"use client";

// 批量出图网页（只给老板用，中文，手机优先）。
// 文件在浏览器里读，一小批一小批把提示词发给后台。一个按钮（老板 2026-12-23）：服务器逐条检查，过了的
// 当场排单。提示词原文只在一处显示：没画的那些条，收在最下面一栏里，老板点开才看得到；原文来自他浏览器里的文件。
// 服务器不记哪条画过，这里在他手机上记一行“上次排到第几条”。
import { useCallback, useEffect, useRef, useState } from "react";
import {
  estimate,
  type Gpu,
  MAX_WORKERS,
} from "@/lib/stream/produce/batch-plan";
import styles from "./desk.module.css";

type Status = {
  dailyUsd: number;
  spentUsd: number;
  doneToday: number;
  leftToday: number;
  cap: number;
  running: number;
  queued: number;
  failedToday: number;
  refusal: { status: number; at: string } | null;
  gpus: Gpu[];
  setting: { gpu: string; workers: number };
};

type Part = { queued: number; skipped: number[]; errored: number[] };
type Missed = { row: number; text: string; why: string };
const LAST = "stream-import-last";

type Row = { positive?: unknown; negative?: unknown };

const when = (t: string | null) =>
  t
    ? new Date(t).toLocaleString("zh-CN", {
        timeZone: "America/Los_Angeles",
        month: "numeric",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      })
    : "";

const money = (n: number) => `$${n.toFixed(2)}`;
const hours = (h: number) =>
  h < 1 ? `${Math.max(1, Math.round(h * 60))} 分钟` : `${h} 小时`;

/** 一个文件读成一行一条。JSON 数组、一行一个 JSON 都认；读不出的行算坏行。 */
function parse(text: string): { rows: Row[]; bad: number; keys: string[] } {
  const keys = new Set<string>();
  const take = (v: unknown, out: Row[]) => {
    if (v && typeof v === "object" && !Array.isArray(v)) {
      for (const k of Object.keys(v)) {
        keys.add(k);
      }
      out.push(v as Row);
      return true;
    }
    return false;
  };
  const trimmed = text.trim();
  if (trimmed.startsWith("[")) {
    try {
      const all = JSON.parse(trimmed) as unknown[];
      const rows: Row[] = [];
      let bad = 0;
      for (const v of all) {
        if (!take(v, rows)) {
          bad += 1;
        }
      }
      return { rows, bad, keys: [...keys] };
    } catch {
      // 不是一个完整的数组，按一行一条再试
    }
  }
  const rows: Row[] = [];
  let bad = 0;
  for (const line of text.split(/\r?\n/)) {
    if (!line.trim()) {
      continue;
    }
    try {
      if (!take(JSON.parse(line), rows)) {
        bad += 1;
      }
    } catch {
      bad += 1;
    }
  }
  return { rows, bad, keys: [...keys] };
}

export function ImportDesk({ token }: { token: string }) {
  const [status, setStatus] = useState<Status | null>(null);
  const [loadError, setLoadError] = useState("");
  const [file, setFile] = useState<{
    name: string;
    rows: Row[];
    bad: number;
    keys: string[];
  } | null>(null);
  const [first, setFirst] = useState(1);
  const [last, setLast] = useState(200);
  const [workers, setWorkerCount] = useState<number | null>(null);
  const [running, setRunning] = useState(false);
  const [done, setDone] = useState(0);
  const [result, setResult] = useState<{ queued: number } | null>(null);
  // 没画的：文件里第几条 + 原文 + 为什么
  const [missed, setMissed] = useState<Missed[]>([]);
  const [previous, setPrevious] = useState<{ file: string; row: number } | null>(
    null
  );
  const [note, setNote] = useState("");
  const stopRef = useRef(false);

  const call = useCallback(
    async <T,>(action: string, extra: object = {}): Promise<T> => {
      const response = await fetch("/api/stream/import", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ token, action, ...extra }),
      });
      if (!response.ok) {
        throw new Error(String(response.status));
      }
      return (await response.json()) as T;
    },
    [token]
  );

  const refresh = useCallback(async () => {
    try {
      setStatus(await call<Status>("status"));
      setLoadError("");
    } catch (error) {
      setLoadError(
        `读不到最新状态（${(error as Error).message}），过一会儿自动再试`
      );
    }
  }, [call]);

  useEffect(() => {
    refresh();
    const timer = window.setInterval(refresh, 15_000);
    return () => window.clearInterval(timer);
  }, [refresh]);

  useEffect(() => {
    try {
      setPrevious(JSON.parse(window.localStorage.getItem(LAST) ?? "null"));
    } catch {
      setPrevious(null);
    }
  }, []);

  const total = file?.rows.length ?? 0;
  const from = Math.max(1, Math.min(first, total || 1));
  const to = Math.max(from, Math.min(last, total || from));
  const picked = file ? to - from + 1 : 0;
  const machines = workers ?? status?.setting.workers ?? 1;
  const chosen =
    status?.gpus.find((g) => g.key === status.setting.gpu) ?? status?.gpus[0];
  const plan =
    status && chosen && picked > 0
      ? estimate(picked, chosen, machines, status.leftToday || status.cap)
      : null;

  function reset() {
    setResult(null);
    setMissed([]);
    setDone(0);
    setNote("");
  }

  async function pickFile(f: File | undefined) {
    if (!f) {
      return;
    }
    const parsed = parse(await f.text());
    setFile({ name: f.name, ...parsed });
    setFirst(1);
    setLast(Math.min(200, parsed.rows.length));
    reset();
  }

  function changeWorkers(next: number) {
    const value = Math.min(MAX_WORKERS, Math.max(1, next));
    setWorkerCount(value);
    call("workers", { workers: value }).catch(() =>
      setNote("台数没存上，再按一次。")
    );
  }

  async function run() {
    if (!file) {
      return;
    }
    stopRef.current = false;
    reset();
    setRunning(true);
    const rows = file.rows.slice(from - 1, to);
    const out: Missed[] = [];
    let queued = 0;
    let reached = from - 1;
    try {
      for (let i = 0; i < rows.length; i += 20) {
        if (stopRef.current) {
          setNote(`停在第 ${reached} 条。接着画就从第 ${reached + 1} 条开始。`);
          break;
        }
        const part = await call<Part>("run", { rows: rows.slice(i, i + 20) });
        queued += part.queued;
        for (const [list, why] of [
          [part.skipped, "没过检查"],
          [part.errored, "检查出错"],
        ] as const) {
          for (const k of list) {
            const text = rows[i + k]?.positive;
            out.push({
              row: from + i + k,
              text: typeof text === "string" ? text.trim() : "",
              why,
            });
          }
        }
        reached = from - 1 + Math.min(rows.length, i + 20);
        const mark = { file: file.name, row: reached };
        window.localStorage.setItem(LAST, JSON.stringify(mark));
        setPrevious(mark);
        setMissed([...out].sort((a, b) => a.row - b.row));
        setResult({ queued });
        setDone(Math.min(rows.length, i + 20));
      }
    } catch (error) {
      setNote(
        `中断了（${(error as Error).message}）。已经排到第 ${reached} 条，接着从第 ${reached + 1} 条开始；紧接着的 20 条可能已经排进去了，再按会画两遍。`
      );
    }
    setRunning(false);
    refresh();
  }

  return (
    <main className={styles.page}>
      <h1 className={styles.title}>批量出图</h1>

      {loadError ? <p className={styles.warn}>{loadError}</p> : null}
      {status ? (
        <section className={styles.top}>
          <div>
            <b>{money(status.spentUsd)}</b>
            <span>今天花了（上限 {money(status.dailyUsd)}）</span>
          </div>
          <div>
            <b>{status.leftToday}</b>
            <span>今天还能画几张</span>
          </div>
          <div>
            <b>{status.running}</b>
            <span>正在画</span>
          </div>
          <div>
            <b>{status.queued}</b>
            <span>排队中</span>
          </div>
        </section>
      ) : (
        <p className={styles.muted}>正在读…</p>
      )}
      {status?.refusal ? (
        <p className={styles.warn}>
          {status.refusal.status === 402
            ? "RunPod 余额不够，单子都还排着，没丢。去 RunPod 充值后，网站每小时会自动接着画。"
            : `RunPod 暂时不收活（${status.refusal.status}），单子都还排着，会自动再试。`}
          （{when(status.refusal.at)}）
        </p>
      ) : null}
      {status && status.leftToday === 0 && status.queued > 0 ? (
        <p className={styles.muted}>今天的额度用完了，排着的明天自动接着画。</p>
      ) : null}

      <section className={styles.card}>
        <h2>1. 选文件</h2>
        <label className={styles.file}>
          {/* 不写 accept：苹果手机不认识 .jsonl，写了就会把这种文件变灰、点不了。读不出的行页面会说 */}
          <input onChange={(e) => pickFile(e.target.files?.[0])} type="file" />
          {file ? file.name : "点这里选一个 txt / jsonl 文件"}
        </label>
        {file ? (
          <p className={styles.muted}>
            一共 {file.rows.length} 条
            {file.bad ? `，${file.bad} 行读不出来（跳过）` : ""}。键：
            {file.keys.join("、") || "没有"}
            {file.keys.includes("positive")
              ? ""
              : "。没有 positive 键，画不了。"}
          </p>
        ) : null}
      </section>

      {file && total > 0 ? (
        <section className={styles.card}>
          <h2>2. 画哪几条</h2>
          <div className={styles.range}>
            <label>
              从第
              <input
                inputMode="numeric"
                min={1}
                onChange={(e) => {
                  setFirst(Number(e.target.value) || 1);
                  reset();
                }}
                type="number"
                value={first}
              />
              条
            </label>
            <label>
              到第
              <input
                inputMode="numeric"
                min={1}
                onChange={(e) => {
                  setLast(Number(e.target.value) || 1);
                  reset();
                }}
                type="number"
                value={last}
              />
              条
            </label>
          </div>
          <p className={styles.muted}>
            共 {picked}{" "}
            条。动漫还是写实自动分好，不用选。同一条排两次会画两遍。
          </p>
          {previous ? (
            <p className={styles.muted}>
              上次排到第 {previous.row} 条（{previous.file}）。
            </p>
          ) : null}
        </section>
      ) : null}

      {file && total > 0 && status && chosen ? (
        <section className={styles.card}>
          <h2>3. 同时开几台</h2>
          <div className={styles.workers}>
            <button onClick={() => changeWorkers(machines - 1)} type="button">
              −
            </button>
            <b>{machines}</b>
            <button onClick={() => changeWorkers(machines + 1)} type="button">
              +
            </button>
            台
          </div>
          <p className={styles.plan}>
            <b>
              {chosen.name} × {machines} 台
            </b>
            <br />约 {money(chosen.hourly)}/小时，热机后一张约 {chosen.seconds}{" "}
            秒{chosen.estimated ? "（估计）" : "（实测）"}
            {plan ? (
              <>
                <br />
                {picked} 张：一张约 {money(plan.each)}，一共约{" "}
                <b>{money(plan.total)}</b>（含开机），
                {plan.days > 1
                  ? `受每天上限限制，要 ${plan.days} 天，第一天约 ${hours(plan.hours)}`
                  : `约 ${hours(plan.hours)}画完`}
              </>
            ) : null}
          </p>
          <p className={styles.muted}>场记板的单子永远先画。</p>
        </section>
      ) : null}

      {file && total > 0 ? (
        <section className={styles.card}>
          <h2>4. 开始</h2>
          <p className={styles.muted}>
            每条先过内容检查（露骨、未成年、真人、版权角色不画），过了的直接排进去画。
          </p>
          <div className={styles.go}>
            <button
              className={styles.primary}
              disabled={running}
              onClick={run}
              type="button"
            >
              {running ? `排单中 ${done}/${picked}` : `开始画 ${picked} 条`}
            </button>
            {running ? (
              <button
                className={styles.ghost}
                onClick={() => {
                  stopRef.current = true;
                }}
                type="button"
              >
                停
              </button>
            ) : null}
          </div>
          {running ? (
            <div className={styles.bar}>
              <i style={{ width: `${(done / Math.max(1, picked)) * 100}%` }} />
            </div>
          ) : null}
          {result ? (
            <p className={styles.tally}>
              排进去 <b>{result.queued}</b> 张，没画 {missed.length} 条
              {result.queued > 0 && !running
                ? "。可以关掉页面，画图在网站上自己跑。"
                : ""}
            </p>
          ) : null}
          {note ? <p className={styles.note}>{note}</p> : null}
        </section>
      ) : null}

      {missed.length > 0 ? (
        <section className={styles.card}>
          <details className={styles.failed}>
            <summary>没画的 {missed.length} 条，点开看</summary>
            <ol>
              {missed.map((f) => (
                <li key={f.row}>
                  <b>
                    第 {f.row} 条 · {f.why}
                  </b>
                  {f.text}
                </li>
              ))}
            </ol>
          </details>
        </section>
      ) : null}
    </main>
  );
}
