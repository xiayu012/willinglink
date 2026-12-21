import assert from "node:assert/strict";
import { openPageFast } from "./pages";

(async () => {
  let calls = 0;
  let clock = 0;
  const silent = (async () => {
    calls++;
    throw new Error("connect timeout");
  }) as unknown as typeof fetch;
  const now = () => clock;
  // 连不上：告诉它换来源；同一个网站 15 分钟内不再试，过后再试
  assert.match(await openPageFast("https://law.example.com/a", 0, silent, now), /use another source/);
  await openPageFast("https://law.example.com/b", 0, silent, now);
  assert.equal(calls, 1);
  clock = 16 * 60_000;
  await openPageFast("https://law.example.com/b", 0, silent, now);
  assert.equal(calls, 2);
  // 能打开的照常读；页面自己报错（404）不算连不上
  const good = (async () => new Response("<p>Section 1. Owners may petition.</p>", { headers: { "content-type": "text/html" } })) as unknown as typeof fetch;
  assert.match(await openPageFast("https://ok.example.com/a", 0, good, now), /Owners may petition/);
  const gone = (async () => new Response("", { status: 404 })) as unknown as typeof fetch;
  assert.match(await openPageFast("https://gone.example.com/a", 0, gone, now), /404/);
  assert.match(await openPageFast("https://gone.example.com/b", 0, good, now), /Owners may petition/);
  console.log("pages ok");
})();
