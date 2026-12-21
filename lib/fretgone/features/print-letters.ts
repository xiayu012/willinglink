// 把每个说明书功能的信打印出来给人读，不调模型、不花钱（2026-12-21：线上抽查 11 种就读出金额丢失、句子不通；其余的没人逐封读过）。
// 用法：npx tsx lib/fretgone/features/print-letters.ts [功能编号...]   每个功能三封：只填必填、全部填上、AI 常见的填法（整句、带句号、动词开头）。
import { MANIFESTS } from "./defs";
import type { Answers, FeatureField } from "./types";

const only = new Set(process.argv.slice(2));
const example = (f: FeatureField, full: boolean) => {
  const eg = f.label.match(/\(e\.g\.,? ([^)]+)\)/)?.[1];
  return full ? `${(eg ?? f.label.replace(/\(.*?\)/g, "").trim()).replace(/^./, (c) => c.toUpperCase())}.` : (eg ?? f.label.replace(/\(.*?\)/g, "").replace(/\?$/, "").trim().toLowerCase());
};
const fill = (fields: FeatureField[], mode: "required" | "all" | "sentence", state: string): Answers => {
  const a: Record<string, unknown> = {};
  for (const f of fields) {
    if (f.kind === "state") a[f.key] = f.states.includes(state) ? state : f.states[0];
    else if (mode === "required" && !f.required) continue;
    else if (f.kind === "check") a[f.key] = mode === "all";
    else if (f.kind === "choice") a[f.key] = f.options[0].id;
    else if (f.kind === "choices") a[f.key] = f.options.slice(0, 2).map((o) => o.id);
    else a[f.key] = example(f, mode === "sentence");
  }
  return a as Answers;
};
for (const m of MANIFESTS) {
  if (only.size && !only.has(m.id)) continue;
  for (const mode of ["required", "all", "sentence"] as const) {
    const a = { ...m.defaults, ...fill(m.fields, mode, "Ohio") } as Answers;
    for (const f of m.fields) if (f.when && !f.when(a)) delete (a as Record<string, unknown>)[f.key];
    let body: string;
    try {
      body = m.letter(a);
    } catch (e) {
      body = `THREW ${String(e).slice(0, 200)}`;
    }
    console.log(`\n######## ${m.id} | ${mode}\n${body}`);
  }
}
