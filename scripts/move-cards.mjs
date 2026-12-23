// 临时工具（2026-12-23）：内行卡和卡片中文短字拆成一个功能一个文件之前开的分支，合 main 时会在两个旧文件上冲突。
// 冲突后跑 node scripts/move-cards.mjs：把这个分支在旧文件里加的、改的条目搬进各功能自己的文件，一字不改。guide-cards.ts 删掉；card-text.ts 用 main 那份（只剩函数）。
// 同一条在两边都改过的，它停下来列出名字，由人来合。这批旧分支都合完以后，这个文件可以删。
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import ts from "typescript";
import { write } from "./gen-feature-index.mjs";

const KINDS = [
  { old: "lib/fretgone/open/guide-cards.ts", list: "CARDS", dir: "lib/fretgone/open/guide-cards", wrap: (v) => `import type { Card } from "../guide-card";\n\nexport const card: Card = ${v};\n` },
  { old: "lib/fretgone/brain/card-text.ts", list: "ZH", dir: "lib/fretgone/brain/card-zh", stays: true, wrap: (v) => `export const zh: [string, string] = ${v};\n` },
];

/** 旧文件里的每一条：编号 → 条目原文（只去掉多出来的一层缩进）。 */
export function entries(source, list) {
  const file = ts.createSourceFile("x.ts", source, ts.ScriptTarget.Latest, true);
  const found = {};
  const visit = (node) => {
    if (ts.isVariableDeclaration(node) && node.name.getText() === list)
      for (const p of node.initializer.properties) found[p.name.text] = p.initializer.getText().replace(/\r/g, "").replace(/\n {2}/g, "\n");
    ts.forEachChild(node, visit);
  };
  visit(file);
  return found;
}

function main() {
  const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
  const git = (...a) => execFileSync("git", a, { cwd: root, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
  const stage = (n, file) => { try { return git("show", `:${n}:${file}`); } catch { return undefined; } };
  const clash = [];
  const todo = [];
  for (const kind of KINDS) {
    const base = stage(1, kind.old);
    const sides = [stage(2, kind.old), stage(3, kind.old)];
    if (base === undefined || sides.every((x) => x === undefined)) continue; // 这个文件没有冲突
    const has = (x) => x !== undefined && Object.keys(entries(x, kind.list)).length > 0;
    const mine = sides.find(has);
    const split = sides.find((x) => x !== mine);
    if (!mine || has(split) || (split === undefined) === Boolean(kind.stays)) throw new Error(`${kind.old}: this is not a branch from before the split meeting main after it`);
    const was = entries(base, kind.list);
    const now = entries(mine, kind.list);
    for (const id of new Set([...Object.keys(was), ...Object.keys(now)])) {
      if (was[id] === now[id]) continue;
      const file = path.join(root, kind.dir, `${id}.ts`);
      const there = fs.existsSync(file) ? fs.readFileSync(file, "utf8").replace(/\r/g, "") : undefined;
      const before = was[id] && kind.wrap(was[id]);
      const after = now[id] && kind.wrap(now[id]);
      if (there === after) continue;
      if (there !== before) clash.push(`${kind.dir}/${id}.ts`);
      else todo.push({ file, after });
    }
    todo.push(kind.stays ? { file: path.join(root, kind.old), after: split } : { gone: kind.old });
  }
  if (clash.length) {
    console.error(`Changed on both sides, merge these by hand first (nothing was moved):\n${clash.join("\n")}`);
    process.exit(1);
  }
  for (const t of todo) {
    if (t.gone) { git("rm", "-q", "--cached", t.gone); fs.rmSync(path.join(root, t.gone), { force: true }); console.log(`${t.gone} removed`); continue; }
    if (t.after) fs.writeFileSync(t.file, t.after); else fs.rmSync(t.file);
    git("add", "-A", t.file);
    console.log(`${path.relative(root, t.file)} ${t.after ? "written" : "removed"}`);
  }
  // 这两个生成文件也早就不进仓库了，旧分支合 main 时同样会冲突，顺手去掉。
  for (const file of ["lib/fretgone/features/defs/index.ts", "lib/fretgone/open/guide-notes.ts"])
    if (git("ls-files", "--", file)) { git("rm", "-q", "--cached", file); console.log(`${file} is generated, no longer tracked`); }
  if (!todo.length) console.log("No conflict in the old card files.");
  write();
}

export { KINDS };
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main();
