import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";

// 把项目本身打开给 AI 翻（2026-12-19 jimmy：“所有的信息本来自己就存在在那里，我们只是做了一个暴露的动作，打开了接口”）。
// 不整理、不抄第二份：直接在源文件里搜。代码、注释、设计文档、开发日志都算；文件怎么进产物见 next.config.ts 的 outputFileTracingIncludes。
// 只有三类不开：会话样本（里面有别的住户的话）、测试（假人假号码会被当真）、二进制和锁文件。这个仓库本来就是公开的。
const ROOTS = ["lib/fretgone", "workers/gmail", "docs", "app", ".claude", "CLAUDE.md"];
const TEXT = /\.(ts|tsx|mjs|md|sql|yaml)$/;
const CLOSED = /(^|\/)(node_modules|worktrees|evals|settings[^/]*\.json)(\/|$)|\.test\.|guide-notes\.ts$/;

type SourceFile = { file: string; lines: string[] };
let cache: SourceFile[] | undefined;
function files(): SourceFile[] {
  if (cache) return cache;
  const out: SourceFile[] = [];
  const walk = (rel: string) => {
    if (CLOSED.test(rel)) return;
    try {
      const full = path.join(/*turbopackIgnore: true*/ process.cwd(), rel);
      if (statSync(full).isDirectory()) for (const x of readdirSync(full)) walk(`${rel}/${x}`);
      else if (TEXT.test(rel)) out.push({ file: rel, lines: readFileSync(full, "utf8").split(/\r?\n/) });
    } catch {}
  };
  for (const r of ROOTS) walk(r);
  cache = out;
  return out;
}

/** 按词找：一行里命中的不同词越多越靠前，同一个文件最多给三处。 */
export function searchProject(query: string): { hits: { at: string; text: string }[]; note?: string } {
  const words = [...new Set(query.toLowerCase().split(/[\s,，、;；]+/).filter((w) => w.length > 1))].slice(0, 12);
  const hits: { at: string; score: number; text: string }[] = [];
  for (const f of files()) {
    const name = f.file.toLowerCase();
    const bonus = words.filter((w) => name.includes(w)).length;
    const here: typeof hits = [];
    f.lines.forEach((l, i) => {
      const low = l.toLowerCase();
      const n = words.filter((w) => low.includes(w)).length;
      if (n) here.push({ at: `${f.file}:${i + 1}`, score: n * 2 + bonus, text: l.trim().slice(0, 320) });
    });
    hits.push(...here.sort((a, b) => b.score - a.score).slice(0, 3));
  }
  const top = hits.sort((a, b) => b.score - a.score).slice(0, 12).map(({ at, text }) => ({ at, text }));
  return top.length ? { hits: top } : { hits: [], note: "Nothing found. Comments and logs are mostly in Chinese, letters and law in English: try both." };
}

/** 从某一行起读一段。 */
export function openFile(file: string, from = 1): { file: string; from: number; to: number; of: number; text: string } | { error: string } {
  const f = files().find((x) => x.file === file.replace(/:\d+$/, ""));
  if (!f) return { error: "no such file; use a path from search_project" };
  const start = Math.max(1, Math.floor(Number(from)) || 1);
  let text = "";
  let at = start;
  for (; at <= f.lines.length && text.length < 9000; at++) text += `${f.lines[at - 1].slice(0, 1500)}\n`;
  return { file: f.file, from: start, to: at - 1, of: f.lines.length, text };
}
