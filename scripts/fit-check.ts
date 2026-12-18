// 自动试穿（2026-12-18 jimmy：新功能像新衣服，要有“穿上”的动作，再有“逐处检查合不合身”的动作；
// 起因是首页上八个功能从没进过导购的目录，是碰巧看见才发现的，这里把“看见”做成程序）。
// 对每个功能，拿它文件里的那句 example（需要这个功能的人会说的话），在真的浏览器里走一遍，逐处看：
//   1 挑到  这句话交给搜索框的导购，购物车里有没有它，排第几
//   2 打开  点“开始”后，它的页面能不能打开
//   3 填上  导购从这句话里听到的每一项，页面上有没有对应填上、选上、勾上（一项一项对）
//   4 信    页面上的信有没有写出来，里面有没有 undefined 这类空洞
// 只报告，不拦任何东西。默认对本机开发服务器跑（不进线上的访客和对话记录）：
//   先起服务：VERCEL_OIDC_TOKEN=<令牌> FRETGONE_GUIDE_HOURLY_LIMIT=2000 npx next dev --turbo -p 3111
//   再跑：    npx tsx scripts/fit-check.ts            全部功能
//             npx tsx scripts/fit-check.ts tow-notice repair   只试这几个（新加或改过的）
//   对线上跑：BASE=https://fretgone.com npx tsx scripts/fit-check.ts <几个编号>（带 team 标记，不算访客；线上每小时有 80 轮的限制）
import fs from "node:fs";
import { chromium, type Page } from "@playwright/test";
import { ALL_FEATURES } from "../lib/fretgone/features/registry";

const BASE = (process.env.BASE || "http://localhost:3111").replace(/\/$/, "");
const only = process.argv.slice(2);
const targets = ALL_FEATURES.filter((f) => f.example && !f.hidden && (only.length ? only.includes(f.id) : true));
const skipped = ALL_FEATURES.filter((f) => !f.example).map((f) => f.id);

type Row = { id: string; picked: number; cart: string[]; opened: boolean; heard: number; filled: number; missing: string[]; letter: "ok" | "none" | "holes"; note?: string };

async function tryOn(page: Page, f: (typeof ALL_FEATURES)[number]): Promise<Row> {
  const row: Row = { id: f.id, picked: 0, cart: [], opened: false, heard: 0, filled: 0, missing: [], letter: "none" };
  await page.goto(`${BASE}/?team=1`, { waitUntil: "domcontentloaded" });
  const box = page.locator("[role=search] input").first();
  await box.waitFor({ timeout: 60_000 });
  await page.waitForTimeout(1200);
  await box.fill(f.example!);
  await page.locator("[role=search] button[type=submit]").click();
  // 购物车出来、而且导购不再忙（第一轮之后它会自己再要一次“下一句问什么”）
  await page.locator('[aria-label="Your cart"]').waitFor({ timeout: 90_000 });
  await page.waitForFunction(() => !/One moment/.test(document.querySelector("[role=search] button[type=submit]")?.textContent || ""), null, { timeout: 60_000 });
  await page.waitForTimeout(2500);
  const guide = await page.evaluate(() => JSON.parse(sessionStorage.getItem("fg-guide") || "null"));
  const items: { id: string; values: Record<string, unknown> }[] = guide?.items ?? [];
  row.cart = items.map((i) => i.id);
  row.picked = row.cart.indexOf(f.id) + 1;
  if (!row.picked) return { ...row, note: "the guide did not put it in the cart" };
  // 点“开始”，再直接去它的页面（购物车会按顺序一个个开，这里只看这一个）
  await page.locator("button", { hasText: /^Start \(/ }).click();
  await page.waitForTimeout(800);
  const slug = f.href.match(/^\/#(.+)$/)?.[1];
  if (slug) await page.evaluate((s) => { location.hash = `#${s}`; }, slug);
  else await page.goto(`${BASE}${f.href}?team=1`, { waitUntil: "domcontentloaded" });
  await page.waitForTimeout(2000);
  const root = slug ? `#${slug}` : "body";
  row.opened = (await page.locator(root).count()) > 0 && (slug ? await page.evaluate((s) => !!document.querySelector(`#${s}:target`), slug) : true);
  if (!row.opened) return { ...row, note: "its page did not open" };
  // 逐项对：导购听到的每一项，页面上有没有
  const dom = await page.evaluate((sel) => {
    const el = document.querySelector(sel)!;
    const fields = [...el.querySelectorAll<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>("input:not([type=checkbox]):not([type=radio]), textarea, select")].map((x) => (x instanceof HTMLSelectElement ? `${x.value}\n${x.selectedOptions[0]?.text ?? ""}` : x.value));
    const ticks = [...el.querySelectorAll<HTMLInputElement>("input[type=checkbox]")].filter((x) => x.checked).length;
    const radios = [...el.querySelectorAll<HTMLInputElement>("input[type=radio]")].filter((x) => x.checked).length;
    const letters = [...el.querySelectorAll("textarea")].map((x) => x.value).filter((v) => v.length > 200);
    return { fields, ticks, radios, letters };
  }, root.split(",")[0]);
  const norm = (s: string) => s.toLowerCase().replace(/\s+/g, " ").trim();
  const hay = dom.fields.map(norm);
  const values = items[row.picked - 1].values;
  let ticksNeeded = 0;
  let radiosLeft = dom.radios;
  for (const [key, v] of Object.entries(values)) {
    if (["to", "hoa", "community"].includes(key) || v === false || v == null || v === "") continue;
    row.heard++;
    if (typeof v === "string") {
      // 单选按钮：只能看出“选了一个”，对不到是哪一个
      if (hay.some((h) => h.split("\n").some((part) => part === norm(v)) || h.includes(norm(v))) || (radiosLeft > 0 && radiosLeft-- > 0)) row.filled++;
      else row.missing.push(key);
    } else {
      // 勾选和多选：页面上勾着的数量够不够（对不到具体哪一个，只对数量）
      const need = Array.isArray(v) ? v.length : 1;
      ticksNeeded += need;
      if (dom.ticks >= ticksNeeded) row.filled++;
      else row.missing.push(key);
    }
  }
  row.letter = !dom.letters.length ? "none" : dom.letters.some((l) => /undefined|\[object|\bnull\b|NaN/.test(l)) ? "holes" : "ok";
  return row;
}

(async () => {
  const browser = await chromium.launch();
  const rows: Row[] = [];
  let next = 0;
  await Promise.all(
    Array.from({ length: Number(process.env.PARALLEL) || 3 }, async () => {
      for (;;) {
        const f = targets[next++];
        if (!f) return;
        const context = await browser.newContext({ viewport: { width: 1200, height: 900 } });
        await context.addCookies([{ name: "fg_team", value: "1", url: BASE }]);
        const page = await context.newPage();
        try {
          rows.push(await tryOn(page, f));
        } catch (e) {
          rows.push({ id: f.id, picked: 0, cart: [], opened: false, heard: 0, filled: 0, missing: [], letter: "none", note: `could not finish: ${String(e instanceof Error ? e.message : e).split("\n")[0].slice(0, 110)}` });
        }
        await context.close();
      }
    }),
  );
  await browser.close();
  rows.sort((a, b) => a.id.localeCompare(b.id));
  const fits = (r: Row) => r.picked > 0 && r.opened && r.missing.length === 0 && r.letter !== "holes";
  for (const r of rows) console.log(`${fits(r) ? "fits " : "CHECK"} ${r.id.padEnd(24)} picked ${r.picked ? `#${r.picked}` : "no"}  opened ${r.opened ? "yes" : "no "}  filled ${r.filled}/${r.heard}  letter ${r.letter}${r.missing.length ? `  not on the page: ${r.missing.join(", ")}` : ""}${r.note ? `  (${r.note}; cart: ${r.cart.join(", ") || "empty"})` : ""}`);
  console.log(`\n${rows.filter(fits).length} of ${rows.length} fit.${skipped.length ? ` No example sentence, not tried: ${skipped.join(", ")}.` : ""}`);
  fs.writeFileSync("fit-check-result.json", JSON.stringify(rows, null, 1));
})();
