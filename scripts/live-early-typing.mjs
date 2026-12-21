// 真浏览器里查：页面程序还没到，人就打字、按发送，会不会丢（app/brain-early.ts）。
// 用法：node scripts/live-early-typing.mjs [网址，默认 https://fretgone.com]   用本机的 Edge 或 Chrome；不真的问 AI，不花钱。
import { chromium } from '@playwright/test';

const SITE = process.argv[2] || 'https://fretgone.com';
const WORDS = 'My HOA will not fix a leak';
const browser = await chromium.launch({ channel: process.env.CHANNEL || 'msedge', headless: true });
const results = [];
/** 每种情况一个全新的窗口；AI 接口换成假的，只看有没有发出去、发的是什么。 */
async function scene(name, { delay = 0, failOnce = false }, act, check) {
  const context = await browser.newContext();
  await context.addCookies([{ name: 'fg_team', value: '1', url: SITE }]);
  const page = await context.newPage();
  const sent = [];
  let failed = false;
  await page.route('**/api/open/brain', (r) => {
    sent.push(JSON.parse(r.request().postData() || '{}').text);
    return r.fulfill({ contentType: 'application/x-ndjson', body: `${JSON.stringify({ t: 'done', text: 'Test answer.', drafts: [], state: { messages: [], drafts: [] } })}\n` });
  });
  await page.route('**/_next/static/**/*.js', async (r) => {
    if (failOnce && !failed) {
      failed = true;
      await new Promise((f) => setTimeout(f, 1500));
      return r.abort('connectionreset');
    }
    if (delay) await new Promise((f) => setTimeout(f, delay));
    return r.continue().catch(() => {});
  });
  try {
    await page.goto(`${SITE}/?team=1`, { waitUntil: 'commit' });
    const box = page.locator('[data-brain-input]');
    await box.waitFor({ timeout: 15_000 });
    await act(page, box);
    await page.waitForFunction(() => window.__fgEarly?.ready, null, { timeout: 25_000 });
    await page.waitForTimeout(800);
    const button = page.locator('form:has([data-brain-input]) button[type=submit]');
    results.push([name, check({ sent, value: await box.inputValue(), disabled: await button.isDisabled() })]);
  } catch (e) {
    results.push([name, `did not finish: ${String(e).slice(0, 120)}`]);
  }
  await context.close();
}
await Promise.all([
  scene('types early, page takes over', { delay: 2500 }, (p, b) => b.fill(WORDS), (r) => (r.value === WORDS && !r.disabled ? '' : JSON.stringify(r))),
  scene('presses send early', { delay: 2500 }, async (p, b) => { await b.fill(WORDS); await p.locator('form:has([data-brain-input]) button[type=submit]').click(); }, (r) => (r.sent.length === 1 && r.sent[0] === WORDS ? '' : JSON.stringify(r))),
  scene('a script fails to load', { failOnce: true }, (p, b) => b.fill(WORDS), (r) => (r.value === WORDS && !r.disabled ? '' : JSON.stringify(r))),
]);
await browser.close();
for (const [name, problem] of results) console.log(`${problem ? 'LOOK' : 'ok  '} ${name} ${problem}`);
process.exitCode = results.some(([, p]) => p) ? 1 : 0;
