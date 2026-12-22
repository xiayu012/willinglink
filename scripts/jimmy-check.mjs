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

/** 另一个新开的 Claude 扮演这个用户：看他第一句话和 AI 最新的回复，说下一句（只说用户会说的话）。 */
function actUser(first, aiTail) {
  const env = Object.fromEntries(Object.entries(process.env).filter(([k]) => !k.startsWith('ANTHROPIC_')));
  const ask = `你在扮演一个真实的美国业主，用手机在跟一个帮 HOA 问题的 AI 聊天。你最先说的是：「${first}」。AI 刚回的话（只截了结尾）如下：\n\n${aiTail}\n\n请只写你下一句要打的话，像真人：一句或两句，口语。AI 问什么你就答什么（州、名字、地址、日期、金额、对方做了什么，没说过的编一个合理的、前后一致的：州用加州或佛州，姓 Lee，地址 12 Oak Lane）；它问你没法知道的就说不知道；如果它已经把信写好了，就说“好，我自己发”。别加引号，别解释。`;
  const got = spawnSync('claude', ['-p', '--model', process.env.JIMMY_PERSONA_MODEL || 'claude-haiku-5-5'], { cwd: process.env.TEMP || '.', env, input: ask, encoding: 'utf8', shell: true, timeout: 120_000 });
  const t = String(got.stdout || '').trim().replace(/^["“「]|["”」]$/g, '').slice(0, 400);
  return got.status === 0 && t ? t : '';
}

const metrics = {};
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
    // 一路操作下去（2026-12-22 老板：“模拟用户的操作，一直在点，一直在发消息，一直使用功能代码”）：
    // 点购物车里的东西，由另一个新开的 Claude 扮演这个用户回答 AI 的追问（报州、名字、地址、日期），一直到信出来为止；
    // 信出来就停，绝不点任何“发送/邮件”的按钮或链接，也不真的发出去。
    const settle = async () => {
      let last = '', same = 0;
      for (let i = 0; i < 90 && same < 6; i++) {
        await page.waitForTimeout(1000);
        const now = await page.locator('[data-guide]').first().innerText({ timeout: 5000 }).catch(() => '');
        const busy = (await page.locator('button[type=submit]').first().innerText().catch(() => '')).includes('…');
        same = now === last && !busy && i > 5 ? same + 1 : 0;
        last = now;
      }
      return last;
    };
    const measure = async (name) => {
      // 点得到、看得清：代码直接量，不靠眼睛（2026-12-22 老板：挑刺转到手机界面的美观和点按体验）。
      const m = await page.evaluate(() => {
        const vw = window.innerWidth;
        const vis = (e) => { const r = e.getBoundingClientRect(); const st = getComputedStyle(e); return r.width > 0 && r.height > 0 && st.visibility !== 'hidden' && st.display !== 'none'; };
        const tap = [...document.querySelectorAll('button, a[href], input, textarea, select, [role=button]')].filter(vis).map((e) => { const r = e.getBoundingClientRect(); return { t: (e.innerText || e.value || e.placeholder || e.getAttribute('aria-label') || e.tagName).slice(0, 30).replace(/\n/g, ' '), w: Math.round(r.width), h: Math.round(r.height), x: Math.round(r.left) }; });
        const small = tap.filter((x) => x.h < 40 || x.w < 40);
        const offscreen = tap.filter((x) => x.x < -2 || x.x + x.w > vw + 2);
        const overflowX = document.documentElement.scrollWidth > vw + 2;
        const clipped = [...document.querySelectorAll('p, span, h1, h2, h3, li, button, label')].filter((e) => vis(e) && e.scrollWidth > e.clientWidth + 2 && getComputedStyle(e).overflowX !== 'visible').slice(0, 8).map((e) => (e.innerText || '').slice(0, 40));
        const tiny = [...document.querySelectorAll('p, span, li, label, button, a')].filter((e) => vis(e) && (e.innerText || '').trim().length > 3 && parseFloat(getComputedStyle(e).fontSize) < 13).slice(0, 8).map((e) => `${(e.innerText || '').slice(0, 30)} (${getComputedStyle(e).fontSize})`);
        return { viewport: vw, smallTap: small.slice(0, 12), offscreen: offscreen.slice(0, 8), pageScrollsSideways: overflowX, clippedText: clipped, tinyText: tiny };
      }).catch(() => ({}));
      metrics[name] = m;
    };
    const shot = async (name) => {
      await measure(name);
      const file = path.join(SHOTS, `case${n + 1}-${name}.png`);
      const bottom = await box.evaluate((e) => e.getBoundingClientRect().bottom + window.scrollY);
      await page.screenshot({ path: file, fullPage: true, clip: { x: 0, y: Math.max(0, bottom - 2400), width: page.viewportSize().width, height: Math.min(2400, bottom + 10) } });
      files.push(file);
    };
    const clicked = new Set();
    const rounds = Number(process.env.JIMMY_DRIVE_ROUNDS || 6);
    for (let r = 1; r <= rounds; r++) {
      const cart = page.locator('section[aria-label="购物车"] button, section[aria-label="Your cart"] button');
      const count = await cart.count();
      let did = '';
      for (let i = 0; i < count && !did; i++) {
        const label = ((await cart.nth(i).innerText().catch(() => '')) || '').trim();
        if (!label || clicked.has(label) || /send|email|mail|发送|邮件/i.test(label)) continue;
        clicked.add(label); did = `click:${label.slice(0, 30)}`;
        console.error(`case ${n + 1} drive ${r} ${did}`);
        await cart.nth(i).click().catch(() => {});
      }
      if (!did) {
        const tail = (await page.locator('[data-guide]').first().innerText({ timeout: 5000 }).catch(() => '')).slice(-1500);
        const reply = actUser(turns[0], tail);
        if (!reply) break;
        did = 'say';
        console.error(`case ${n + 1} drive ${r} say: ${reply.slice(0, 50)}`);
        await box.fill(reply);
        await box.press('Enter');
      }
      const now = await settle();
      await shot(`drive${r}`);
      if (/Subject:|Dear (Board|Members)|To the (whole )?Board/i.test(now) && r >= 2) break;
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
  const UI = process.env.JIMMY_MODE === 'ui';
  const ask = `${UI ? readFileSync(path.join(DIR, 'ui-checklist.md'), 'utf8') : readFileSync(path.join(DIR, 'checklist.md'), 'utf8')}\n\n用 Read 工具看这些截图（同一个 case 的 turn2 是接着 turn1 聊的；drive1、drive2… 是他接着一路操作的每一步（点购物车里的功能、回答 AI 的追问，直到信出来；扮演他的是另一个 Claude，不是真人，别挑它说的话）。重点看：每一步走不走得下去、有没有卡死或空白、要不要他重复说过的话或自己补事实、信出来了没有、信里的事实对不对、“怎么发出去”找不找得到、按钮和文字在手机上是否被遮住或挤成一团）：${files.map((f) => path.basename(f)).join('、')}${UI ? `\n\n代码量出来的每张图的界面数据（点按目标尺寸、是否超出屏幕、横向滚动、被截断的文字、过小的字）：\n${JSON.stringify(metrics).slice(0, 9000)}` : ''}`;
  // 走订阅的本机 Claude：去掉本机可能指向别家模型的 ANTHROPIC_* 设置（2026-12-21 实测有一个指向 deepseek）。
  const env = Object.fromEntries(Object.entries(process.env).filter(([k]) => !k.startsWith('ANTHROPIC_')));
  const got = spawnSync('claude', ['-p', '--allowedTools', 'Read', '--model', process.env.JIMMY_CHECK_MODEL || 'claude-sonnet-5-5'], { cwd: room, env, input: ask, encoding: 'utf8', shell: true, timeout: 600_000 });
  if (got.status !== 0) throw new Error((got.stderr || got.stdout || 'claude did not run').slice(0, 500));
  return got.stdout;
}

const given = process.argv.slice(2);
console.log(judge(given.length ? given.map((f) => path.resolve(f)) : await shoot()));
