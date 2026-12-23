"use client";

// 批量出图网页（只给老板用，中文，手机优先）。
// 文件在浏览器里读，一小批一小批把提示词发给后台；页面上从不显示提示词原文，只显示数字。
// 先“检查”（服务器逐条筛查），再“开始”（只排筛查通过的）。老板 2026-12-23 去掉了“每一批”那一栏和复制摘要。
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  choose,
  estimate,
  type Goal,
  type Gpu,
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
  paused: number;
  failedToday: number;
  refusal: { status: number; at: string } | null;
  gpus: Gpu[];
  setting: { gpu: string; workers: number };
  endpoint: { gpuTypeIds: string[]; workersMax: number } | null;
  maxWorkers: number;
};

type Tally = {
  draw: number;
  skip: number;
  error: number;
  empty: number;
  duplicate: number;
};
const zero: Tally = { draw: 0, skip: 0, error: 0, empty: 0, duplicate: 0 };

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
  const [goal, setGoal] = useState<Goal | "manual">("auto");
  const [gpu, setGpu] = useState("4090");
  const [workers, setWorkers] = useState(1);
  const [batch, setBatch] = useState<string | null>(null);
  const [phase, setPhase] = useState<
    "idle" | "checking" | "checked" | "starting" | "started"
  >("idle");
  const [done, setDone] = useState(0);
  const [tally, setTally] = useState<Tally>(zero);
  // 没过检查的是文件里第几条（从 1 数）：只在这台手机上从文件里取原文显示，不发给谁
  const [skipped, setSkipped] = useState<number[]>([]);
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

  const total = file?.rows.length ?? 0;
  const from = Math.max(1, Math.min(first, total || 1));
  const to = Math.max(from, Math.min(last, total || from));
  const picked = file ? to - from + 1 : 0;
  // 检查前按选了几条估，检查后按通过的估
  const count = phase === "idle" ? picked : tally.draw;

  // 自动 / 省钱 / 最快：按目的算出卡和台数
  useEffect(() => {
    if (!status || goal === "manual" || count <= 0) {
      return;
    }
    // 换不了卡型时只在现在这张卡上挑台数
    const gpus = status.endpoint
      ? status.gpus
      : status.gpus.filter((g) => g.key === status.setting.gpu);
    const pick = choose(goal, count, gpus.length ? gpus : status.gpus);
    setGpu(pick.gpu);
    setWorkers(pick.workers);
  }, [goal, count, status]);

  const chosen = status?.gpus.find((g) => g.key === gpu) ?? status?.gpus[0];
  const plan = useMemo(
    () =>
      status && chosen && count > 0
        ? estimate(count, chosen, workers, status.leftToday || status.cap)
        : null,
    [status, chosen, workers, count]
  );

  async function pickFile(f: File | undefined) {
    if (!f) {
      return;
    }
    const parsed = parse(await f.text());
    setFile({ name: f.name, ...parsed });
    setFirst(1);
    setLast(Math.min(200, parsed.rows.length));
    setPhase("idle");
    setTally(zero);
    setSkipped([]);
    setBatch(null);
    setNote("");
  }

  async function check() {
    if (!file) {
      return;
    }
    stopRef.current = false;
    setPhase("checking");
    setNote("");
    setTally(zero);
    setDone(0);
    try {
      const id =
        batch ??
        (
          await call<{ batch: string }>("create", {
            file: file.name,
            first: from,
            last: to,
          })
        ).batch;
      setBatch(id);
      const rows = file.rows.slice(from - 1, to);
      let sum = { ...zero };
      const missed: number[] = [];
      setSkipped([]);
      for (let i = 0; i < rows.length; i += 20) {
        if (stopRef.current) {
          setNote(
            "检查停在一半。再点“检查”会接着把剩下的查完，查过的不会重复花钱。"
          );
          break;
        }
        const part = await call<Tally & { skippedAt?: number[] }>("check", {
          batch: id,
          rows: rows.slice(i, i + 20),
        });
        sum = {
          draw: sum.draw + part.draw,
          skip: sum.skip + part.skip,
          error: sum.error + part.error,
          empty: sum.empty + part.empty,
          duplicate: sum.duplicate + part.duplicate,
        };
        for (const at of part.skippedAt ?? []) {
          missed.push(from + i + at);
        }
        setSkipped([...missed]);
        setTally(sum);
        setDone(Math.min(rows.length, i + 20));
      }
      setPhase("checked");
    } catch (error) {
      setNote(
        `检查中断了（${(error as Error).message}）。再点一次“检查”接着来。`
      );
      setPhase("checked");
    }
  }

  async function start() {
    if (!file || !batch) {
      return;
    }
    setPhase("starting");
    setNote("");
    try {
      const same =
        status?.setting.gpu === gpu && status?.setting.workers === workers;
      if (!same) {
        const applied = await call<{ ok: boolean; why?: string }>("gpu", {
          gpu,
          workers,
        });
        if (!applied.ok) {
          setNote(`卡型没换成：${applied.why}。台数已改，这一批用原来的卡画。`);
        }
      }
      const rows = file.rows.slice(from - 1, to);
      let queued = 0;
      for (let i = 0; i < rows.length; i += 50) {
        const part = await call<{ queued: number }>("start", {
          batch,
          rows: rows.slice(i, i + 50),
        });
        queued += part.queued;
      }
      setPhase("started");
      setNote(
        queued > 0
          ? `排进去 ${queued} 张。顶上的数字每 15 秒更新一次，可以关掉页面，画图在网站上自己跑。`
          : "没有新的可排：通过检查的都已经排过了。"
      );
      refresh();
    } catch (error) {
      setNote(
        `排单中断了（${(error as Error).message}）。再点一次“开始”，排过的不会重复。`
      );
      setPhase("checked");
    }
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
            <b>{status.queued + status.paused}</b>
            <span>
              排队中{status.paused ? `（${status.paused} 张暂停）` : ""}
            </span>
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
                  setPhase("idle");
                  setBatch(null);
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
                  setPhase("idle");
                  setBatch(null);
                }}
                type="number"
                value={last}
              />
              条
            </label>
          </div>
          <p className={styles.muted}>
            共 {picked}{" "}
            条。直接进你的工作流，不用选动漫或写实。排过的、检查过的同一条不会再花钱。
          </p>
        </section>
      ) : null}

      {file && total > 0 && status ? (
        <section className={styles.card}>
          <h2>3. 显卡</h2>
          <div className={styles.goals}>
            {(
              [
                ["auto", "自动"],
                ["cheap", "最省钱"],
                ["fast", "最快"],
                ["manual", "我自己选"],
              ] as const
            ).map(([key, name]) => (
              <button
                className={goal === key ? styles.on : ""}
                key={key}
                onClick={() => setGoal(key)}
                type="button"
              >
                {name}
              </button>
            ))}
          </div>
          {goal === "manual" ? (
            <div className={styles.manual}>
              {status.gpus.map((g) => {
                const locked = !status.endpoint && g.key !== status.setting.gpu;
                return (
                  <button
                    className={gpu === g.key ? styles.on : ""}
                    disabled={locked}
                    key={g.key}
                    onClick={() => setGpu(g.key)}
                    type="button"
                  >
                    {g.name}
                    {locked ? "（暂不能换）" : ""}
                  </button>
                );
              })}
              <div className={styles.workers}>
                同时开
                <button
                  onClick={() => setWorkers(Math.max(1, workers - 1))}
                  type="button"
                >
                  −
                </button>
                <b>{workers}</b>
                <button
                  onClick={() =>
                    setWorkers(Math.min(status.maxWorkers, workers + 1))
                  }
                  type="button"
                >
                  +
                </button>
                台
              </div>
            </div>
          ) : null}
          {chosen ? (
            <p className={styles.plan}>
              <b>
                {chosen.name} × {workers} 台
              </b>
              <br />约 {money(chosen.hourly)}/小时，热机后一张约{" "}
              {chosen.seconds} 秒
              {chosen.estimated ? "（估计，跑过后换成实测）" : "（实测）"}
              {plan ? (
                <>
                  <br />
                  {count} 张：一张约 {money(plan.each)}，一共约{" "}
                  <b>{money(plan.total)}</b>（含开机），
                  {plan.days > 1
                    ? `受每天上限限制，要 ${plan.days} 天，第一天约 ${hours(plan.hours)}`
                    : `约 ${hours(plan.hours)}画完`}
                </>
              ) : null}
            </p>
          ) : null}
          <p className={styles.muted}>
            {status.endpoint
              ? `现在 RunPod 上：${status.endpoint.gpuTypeIds.join("、") || "没写卡型"}。换卡会同时影响场记板。`
              : "网站读不到 RunPod 的服务设置，卡型暂不能换，台数照样能改。"}
            场记板的单子永远先画。
          </p>
        </section>
      ) : null}

      {file && total > 0 ? (
        <section className={styles.card}>
          <h2>4. 先检查，再开始</h2>
          <p className={styles.muted}>
            检查：每条提示词先过一遍内容检查（露骨、未成年、真人不画），只报数，不画图。
          </p>
          <div className={styles.go}>
            <button
              disabled={phase === "checking" || phase === "starting"}
              onClick={check}
              type="button"
            >
              {phase === "checking" ? `检查中 ${done}/${picked}` : "检查"}
            </button>
            {phase === "checking" ? (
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
            <button
              className={styles.primary}
              disabled={phase !== "checked" || tally.draw === 0}
              onClick={start}
              type="button"
            >
              {phase === "starting"
                ? "排单中…"
                : `开始画${tally.draw ? ` ${tally.draw} 张` : ""}`}
            </button>
          </div>
          {phase === "checking" ? (
            <div className={styles.bar}>
              <i style={{ width: `${(done / Math.max(1, picked)) * 100}%` }} />
            </div>
          ) : null}
          {phase !== "idle" ? (
            <p className={styles.tally}>
              能画 <b>{tally.draw}</b>，没过 {tally.skip}
              {tally.duplicate
                ? `，已经画过的 ${tally.duplicate}（不再画第二遍）`
                : ""}
              {tally.empty ? `，空的 ${tally.empty}` : ""}
              {tally.error ? (
                <>
                  ，<span className={styles.bad}>检查出错 {tally.error}</span>
                  （没算通过，再点“检查”会只重查这些）
                </>
              ) : null}
            </p>
          ) : null}
          {note ? <p className={styles.note}>{note}</p> : null}
        </section>
      ) : null}

      {file && skipped.length > 0 ? (
        <section className={styles.card}>
          <details>
            <summary className={styles.fold}>
              没过检查的 {skipped.length} 条（点开看原文）
            </summary>
            <ol className={styles.missed}>
              {skipped.map((n) => {
                const row = file.rows[n - 1] ?? {};
                return (
                  <li key={n}>
                    <b>第 {n} 条</b>
                    <p>{String(row.positive ?? "")}</p>
                    {row.negative ? (
                      <p className={styles.muted}>
                        反向：{String(row.negative)}
                      </p>
                    ) : null}
                  </li>
                );
              })}
            </ol>
          </details>
        </section>
      ) : null}
    </main>
  );
}
