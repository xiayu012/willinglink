// 功能名单自动生成（2026-12-18 jimmy：平时开发新功能，就是自动往名单里加；名单是按名字索引的列表）。
// 扫 lib/fretgone/features/defs/ 里的每个说明书文件，写出 index.ts：按名字索引的 MANIFEST_BY_ID（说明书功能）和 LISTED_BY_ID（专用页面的功能），以及对应的两个列表。
// 开发（pnpm dev）和构建（pnpm build）开头都会跑它，所以新增一个说明书文件就自动进名单，不用手工登记。
// 文件名必须是 <编号>.ts，里面必须有且只有一个 `export const xxx: FeatureManifest`（或 `ListedFeature`），编号要和文件名一致；不对就报错停下。
// 用法：node scripts/gen-feature-index.mjs          写文件
//       node scripts/gen-feature-index.mjs --check  只检查磁盘上的 index.ts 是不是最新（测试里用）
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
// （pnpm dev 和 pnpm build 开头会自动跑；测试会检查它是不是最新。）
import type { FeatureManifest, ListedFeature } from "../types";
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
export const MANIFESTS: FeatureManifest[] = Object.values(MANIFEST_BY_ID);
export const LISTED: ListedFeature[] = Object.values(LISTED_BY_ID);
`;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const next = generate();
  const file = path.join(dir, "index.ts");
  const now = fs.existsSync(file) ? fs.readFileSync(file, "utf8").replace(/\r\n/g, "\n") : "";
  if (process.argv.includes("--check")) {
    if (now !== next) {
      console.error("lib/fretgone/features/defs/index.ts is out of date. Run: node scripts/gen-feature-index.mjs");
      process.exit(1);
    }
    console.log("feature index is up to date");
  } else if (now !== next) {
    fs.writeFileSync(file, next);
    console.log("feature index written");
  }
}
