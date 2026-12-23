// 功能名单自动生成（2026-12-18 jimmy：平时开发新功能，就是自动往名单里加；名单是按名字索引的列表）。
// 扫 lib/fretgone/features/defs/ 里的每个说明书文件，写出 index.ts：按名字索引的 MANIFEST_BY_ID（说明书功能）和 LISTED_BY_ID（专用页面的功能），以及对应的两个列表。
// 写出来的文件（index.ts、guide-notes.ts，以及内行卡、卡片中文短字两个文件夹的 index.ts）不进仓库（2026-12-23：几个分支同时加功能，天天撞在这两个文件上）。
// 装依赖（postinstall）、pnpm dev、pnpm build 和用到它们的测试都会先跑它，所以新增一个说明书文件就自动进名单，不用手工登记。
// 文件名必须是 <编号>.ts，里面必须有且只有一个 `export const xxx: FeatureManifest`（或 `ListedFeature`），编号要和文件名一致；不对就报错停下。
// 用法：node scripts/gen-feature-index.mjs（刚合进别人的改动、编辑器说找不到名单时，手工跑一下）
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const dir = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "lib", "fretgone", "features", "defs");

export function generate() {
  const files = fs.readdirSync(dir).filter((f) => f.endsWith(".ts") && f !== "index.ts").sort();
  const rows = files.map((file) => {
    const src = fs.readFileSync(path.join(dir, file), "utf8");
    const found = [...src.matchAll(/^export const (\w+): (FeatureManifest|ListedFeature)\b/gm)];
    if (found.length !== 1) throw new Error(`${file}: expected exactly one "export const name: FeatureManifest" or "export const name: ListedFeature", found ${found.length}`);
    const names = [found[0][1]];
    const listed = found[0][2] === "ListedFeature";
    const id = src.match(/^\s*id: "([a-z-]+)",/m)?.[1];
    if (id !== file.slice(0, -3)) throw new Error(`${file}: the manifest id "${id}" must match the file name`);
    return { id, name: names[0], file: file.slice(0, -3), listed };
  });
  return `// 自动生成，不要手改。来源：这个文件夹里的每个说明书文件。重新生成：node scripts/gen-feature-index.mjs
// （装依赖、pnpm dev、pnpm build 和测试都会自动跑；这个文件不进仓库。）
import { type FeatureManifest, type ListedFeature, withPlainDates } from "../types";
${rows.map((r) => `import { ${r.name} } from "./${r.file}";`).join("\n")}

/** 说明书功能：页面、栏位、信都由说明书生成。按编号索引，新增文件后自动出现在这里。 */
export const MANIFEST_BY_ID = {
${rows.filter((r) => !r.listed).map((r) => `  "${r.id}": ${r.name},`).join("\n")}
} satisfies Record<string, FeatureManifest>;

/** 专用页面的功能：只登记进名单。按编号索引。 */
export const LISTED_BY_ID = {
${rows.filter((r) => r.listed).map((r) => `  "${r.id}": ${r.name},`).join("\n")}
} satisfies Record<string, ListedFeature>;

export type ManifestId = keyof typeof MANIFEST_BY_ID;
export const MANIFESTS: FeatureManifest[] = Object.values(MANIFEST_BY_ID).map(withPlainDates);
export const LISTED: ListedFeature[] = Object.values(LISTED_BY_ID);
`;
}

// 导购的背景材料（2026-12-19 jimmy：以后开发新功能、丰富旧功能时，上下文自动装给搜索框 AI）。
// 开发时写在功能文件和它的写信模块里的 // 注释（为什么这样设计、引了哪些条文、哪些没读过）就是它要知道的；这里原样收进一个文件。
const root = path.join(dir, "..", "..", "..", "..");
const comments = (file) => (fs.existsSync(file) ? fs.readFileSync(file, "utf8").split(/\r?\n/).filter((l) => /^\/\/ ?/.test(l)).map((l) => l.replace(/^\/\/ ?/, "").trim()).filter(Boolean) : []);
export const notesFile = path.join(root, "lib", "fretgone", "open", "guide-notes.ts");
export function generateNotes() {
  const rows = fs.readdirSync(dir).filter((f) => f.endsWith(".ts") && f !== "index.ts").sort().flatMap((file) => {
    if (/^  hidden: true\b/m.test(fs.readFileSync(path.join(dir, file), "utf8"))) return []; // 还没给网站 AI 看的功能，注释也不收
    const id = file.slice(0, -3);
    const text = [...comments(path.join(dir, file)), ...comments(path.join(root, "workers", "gmail", `${id}.mjs`))].join(" ").slice(0, 1200);
    return text ? [`  "${id}": ${JSON.stringify(text)},`] : [];
  });
  return `// 自动生成，不要手改（node scripts/gen-feature-index.mjs）。内容是各功能代码里的开发注释，只给导购看。
export const NOTES: Record<string, string> = {
${rows.join("\n")}
};
`;
}

// 内行卡（guide-cards/）和购物车卡片的中文短字（card-zh/）：一个功能一个文件，文件名就是功能编号，这里收成一张表。
// 2026-12-23 之前各是一个大文件，几个分支同时加功能时总撞在同一处。
const perFeature = [
  { folder: path.join(root, "lib", "fretgone", "open", "guide-cards"), item: "card", list: "CARDS", type: "Card", head: `import type { Card } from "../guide-card";\n` },
  { folder: path.join(root, "lib", "fretgone", "brain", "card-zh"), item: "zh", list: "ZH", type: "[string, string]", head: "" },
];
export function generateList({ folder, item, list, type, head }) {
  // 旧的大文件若还在（旧分支合进来、或照旧说明写的），import 会先找到它，新写的卡就全被盖住。
  if (fs.existsSync(`${folder}.ts`)) throw new Error(`${path.relative(root, `${folder}.ts`)}: this is now one file per feature in ${path.basename(folder)}/. In a merge, run node scripts/move-cards.mjs`);
  const ids = fs.readdirSync(folder).filter((f) => f.endsWith(".ts") && f !== "index.ts").map((f) => f.slice(0, -3)).sort();
  for (const id of ids) {
    if (!fs.existsSync(path.join(dir, `${id}.ts`))) throw new Error(`${path.relative(root, path.join(folder, `${id}.ts`))}: no feature has this id; name the file after the feature`);
    if (!new RegExp(`^export const ${item}\\b`, "m").test(fs.readFileSync(path.join(folder, `${id}.ts`), "utf8"))) throw new Error(`${path.relative(root, path.join(folder, `${id}.ts`))}: expected "export const ${item}"`);
  }
  return `// 自动生成，不要手改（node scripts/gen-feature-index.mjs）。来源：这个文件夹里的每个文件，一个功能一个；这个文件不进仓库。
${head}${ids.map((id, i) => `import { ${item} as ${item}${i} } from "./${id}";`).join("\n")}

export const ${list}: Record<string, ${type}> = {
${ids.map((id, i) => `  "${id}": ${item}${i},`).join("\n")}
};
`;
}

// 内容没变就不写，免得开发服务器白白重编译。
export function write() {
  for (const [file, next] of [[path.join(dir, "index.ts"), generate()], [notesFile, generateNotes()], ...perFeature.map((p) => [path.join(p.folder, "index.ts"), generateList(p)])]) {
    if (fs.existsSync(file) && fs.readFileSync(file, "utf8") === next) continue;
    fs.writeFileSync(file, next);
    console.log(`${path.relative(root, file)} written`);
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) write();
