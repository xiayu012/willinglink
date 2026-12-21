// 上线后自己挑刺（2026-12-21 老板：让它自己运转，打磨好了再给人看）。
// 手机尺寸问几道题并追问、截图，再开一个全新的本机 Claude（走订阅）只看截图和清单挑毛病。清单放在仓库外。
// 用法：node scripts/jimmy-check.mjs            跑一轮
//       node scripts/jimmy-check.mjs 图1 图2 …   只拿现成的图考挑刺的人
import { spawnSync } from 'node:child_process';
import { copyFileSync, mkdirSync, readFileSync, rmSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';

const DIR = process.env.JIMMY_CHECK_DIR || 'D:/tmp/hoa-cluster/jimmy-check';
const ROOT = process.env.WILLINGLINK_ROOT || 'D:/WillingLink';
const SHOTS = path.join(DIR, 'shots');
// [第一句, 追问]
const CASES = [
  ['园林公司割草时石子打裂了我家窗户，换玻璃要400美元。怎么让HOA付钱？我在加州。', '钱他们赔了，现在反过来给我发罚单说窗户破着违规。'],
  ['我的社区还由开发商管着。装围栏的申请被拒，说离房子不到5英尺，申请里明明是10英尺。', '佛州。帮我写吧。'],
  ['I paid on time and my HOA in Ohio still added a $25 late fee.'],
  ['Water is coming through my ceiling from the unit above and they ignore me.'],
];

const MORE = ['园林公司是 HOA 雇的，事情发生在昨天下午。邮箱是 board@example.com。', '我叫 Lee，住 12 号，是 6 月 1 日提交申请、6 月 20 日收到拒绝的。', 'I paid on March 1 by check, due date was March 5. My name is Lee, unit 12.', 'It started last night. My name is Lee, unit 12, the upstairs owner is in unit 22.'];

async function shoot() {
  const { chromium, devices } = createRequire(`${ROOT}/package.json`)('@playwright/test');
  rmSync(SHOTS, { recursive: true, force: true });
  mkdirSync(SHOTS, { recursive: true });
  const browser = await chromium.launch();
  const files = [];
  for (const [n, turns] of CASES.entries()) {
    const context = await browser.newContext({ ...devices['iPhone 13'], deviceScaleFactor: 2 });
    await context.addCookies([{ name: 'fg_team', value: '1', domain: 'fretgone.com', path: '/' }]);
    const page = await context.newPage();
    await page.goto('https://fretgone.com/?team=1', { waitUntil: 'domcontentloaded', timeout: 60_000 });
    await page.locator('[data-guide] textarea, [data-guide] input:not([type="file"])').first().waitFor({ timeout: 60_000 });
    await page.waitForTimeout(2500);
    const box = page.locator('[data-guide] input:not([type="file"]), [data-guide] textarea').first();
    for (const [t, text] of turns.entries()) {
      console.error(`case ${n + 1} turn ${t + 1}`);
      await box.fill(text);
      await box.press('Enter');
      // 不等网络请求结束（流式回答上 finished() 会一直挂着）：页面文字 6 秒不再变就算答完。
      let last = '', same = 0;
      for (let i = 0; i < 90 && same < 6; i++) {
        await page.waitForTimeout(1000);
        const now = await page.locator('[data-guide]').first().innerText({ timeout: 5000 }).catch(() => '');
        // 还在写信时按钮是“…”，不算答完。
        const busy = (await page.locator('button[type=submit]').first().innerText().catch(() => '')).includes('…');
        same = now === last && !busy && i > 5 ? same + 1 : 0;
        last = now;
      }
      // 这一轮从他那句话开始到输入框，一整段截下来。
      const from = await page.getByText(text.slice(0, 20)).last().evaluate((e) => e.getBoundingClientRect().top + window.scrollY, null, { timeout: 5000 }).catch(() => 0);
      const to = await box.evaluate((e) => e.getBoundingClientRect().bottom + window.scrollY);
      const file = path.join(SHOTS, `case${n + 1}-turn${t + 1}.png`);
      await page.screenshot({ path: file, fullPage: true, clip: { x: 0, y: Math.max(0, from - 10), width: page.viewportSize().width, height: Math.min(to - from + 20, 2600) } });
      files.push(file);
    }
    // 走到底：点购物车第一样的“开始”，再按它问的补一句，各截一张（2026-12-21：卡在哪里只有走过才知道）。
    const start = page.locator('section[aria-label="购物车"] button, section[aria-label="Your cart"] button').first();
    if (await start.count()) {
      for (const [t, step] of [['start', () => start.click()], ['more', async () => { await box.fill(MORE[n]); await box.press('Enter'); }]]) {
        console.error(`case ${n + 1} ${t}`);
        await step();
        let last = '', same = 0;
        for (let i = 0; i < 90 && same < 6; i++) {
          await page.waitForTimeout(1000);
          const now = await page.locator('[data-guide]').first().innerText({ timeout: 5000 }).catch(() => '');
          const busy = (await page.locator('button[type=submit]').first().innerText().catch(() => '')).includes('…');
          same = now === last && !busy && i > 5 ? same + 1 : 0;
          last = now;
        }
        const file = path.join(SHOTS, `case${n + 1}-${t}.png`);
        const bottom = await box.evaluate((e) => e.getBoundingClientRect().bottom + window.scrollY);
        await page.screenshot({ path: file, fullPage: true, clip: { x: 0, y: Math.max(0, bottom - 2400), width: page.viewportSize().width, height: Math.min(2400, bottom + 10) } });
        files.push(file);
      }
    }
    await context.close();
  }
  await browser.close();
  return files;
}

function judge(files) {
  const room = path.join(DIR, 'room');
  rmSync(room, { recursive: true, force: true });
  mkdirSync(room, { recursive: true });
  // 挑刺的人在一个空目录里，只有图。
  for (const f of files) copyFileSync(f, path.join(room, path.basename(f)));
  const ask = `${readFileSync(path.join(DIR, 'checklist.md'), 'utf8')}\n\n用 Read 工具看这些截图（同一个 case 的 turn2 是接着 turn1 聊的；start 是他点了购物车里的“开始”之后，more 是他按要求补了信息之后。重点看这两张：走不走得下去、要不要他多打字或重复说过的话、信和“怎么发出去”找不找得到）：${files.map((f) => path.basename(f)).join('、')}`;
  // 走订阅的本机 Claude：去掉本机可能指向别家模型的 ANTHROPIC_* 设置（2026-12-21 实测有一个指向 deepseek）。
  const env = Object.fromEntries(Object.entries(process.env).filter(([k]) => !k.startsWith('ANTHROPIC_')));
  const got = spawnSync('claude', ['-p', '--allowedTools', 'Read', '--model', process.env.JIMMY_CHECK_MODEL || 'claude-sonnet-5-5'], { cwd: room, env, input: ask, encoding: 'utf8', shell: true, timeout: 600_000 });
  if (got.status !== 0) throw new Error((got.stderr || got.stdout || 'claude did not run').slice(0, 500));
  return got.stdout;
}

const given = process.argv.slice(2);
console.log(judge(given.length ? given.map((f) => path.resolve(f)) : await shoot()));
