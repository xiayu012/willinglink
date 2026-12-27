#!/usr/bin/env node
// 几只手的真邮件走查，一条命令（2026-12-27：原来在电脑上一步步手工走）。
//   node scripts/hand-walk.mjs            六条全走
//   node scripts/hand-walk.mjs send photo forms bounce   只走点到的
//     send   寄信（回一个 YES），对方回信后寄第二封（再回一个 YES）
//     mailsend  同 send，但从头走邮件：发邮件请我们代寄，对方反驳，下一封再回一个 YES
//     photo  开照片记录、传一张照片、回话寄回来
//     forms  邮件要表格：附件打得开、里面的值对
//     bounce 寄到不存在的地址，看退信
//     meeting 网页上提开董事会，回 YES，董事收到邀请，然后一定回 STOP 取消（出错也先取消），不会有电话打出去。
//             同一邮箱一天只能开两场。
// 只用两个测试邮箱 fg-owner1（业主）和 fg-vendor1（对方），人物和小区都是编的。
// 钥匙：AgentMail 的同 e2e-mail.mjs，网站 AI 的同 ask.mjs（lab 那把）。
// 垃圾邮件箱和回收站也读，每封信都说明落在哪；第一个错误就停；最后打印秒数和网站报出来的花费。
import { createRequire } from 'node:module';
import { deflateSync } from 'node:zlib';
import { fileURLToPath } from 'node:url';
import { ask as liveAsk } from './ask.mjs';
import { call, inboxId, TO } from './e2e-mail.mjs';

const SITE = 'https://fretgone.com';
export const OWNER = inboxId('fg-owner1');
export const VENDOR = inboxId('fg-vendor1');
const enc = encodeURIComponent;
const at = (inbox, rest) => `/inboxes/${enc(inbox)}/messages${rest}`;

export const mailIo = {
  list: async (inbox) => (await call('GET', at(inbox, '?limit=50&include_spam=true&include_trash=true'))).messages || [],
  get: (inbox, id) => call('GET', at(inbox, `/${enc(id)}`)),
  send: (inbox, subject, text) => call('POST', at(inbox, '/send'), { to: [TO], subject, text }),
  reply: (inbox, id, text) => call('POST', at(inbox, `/${enc(id)}/reply-all`), { text }),
  attachment: async (inbox, id, attachmentId) => {
    const { download_url: url } = await call('GET', at(inbox, `/${enc(id)}/attachments/${enc(attachmentId)}`));
    const res = await fetch(url);
    if (!res.ok) throw new Error(`附件下载失败 ${res.status}`);
    return Buffer.from(await res.arrayBuffer());
  },
  ask: liveAsk,
  fetch: (url, init) => fetch(url, init),
  sleep: (ms) => new Promise((r) => setTimeout(r, ms)),
  log: (line) => console.log(line),
};

export const landedIn = (m) => {
  const labels = (m.labels || []).map((l) => String(l).toLowerCase());
  return labels.includes('spam') ? '垃圾邮件箱' : labels.includes('trash') ? '回收站' : '收件箱';
};
const textOf = (m) => String(m.text || m.extracted_text || '');

/** 一张纯色 PNG。 */
export function png(size = 64) {
  const crc = (buf) => {
    let c = ~0;
    for (const b of buf) { c ^= b; for (let i = 0; i < 8; i++) c = (c >>> 1) ^ (0xedb88320 & -(c & 1)); }
    return (~c) >>> 0;
  };
  const chunk = (type, data) => {
    const body = Buffer.concat([Buffer.from(type), data]);
    const out = Buffer.alloc(body.length + 8);
    out.writeUInt32BE(data.length, 0);
    body.copy(out, 4);
    out.writeUInt32BE(crc(body), body.length + 4);
    return out;
  };
  const head = Buffer.alloc(13);
  head.writeUInt32BE(size, 0);
  head.writeUInt32BE(size, 4);
  head.set([8, 2, 0, 0, 0], 8);
  const row = Buffer.concat([Buffer.from([0]), Buffer.alloc(size * 3, 0x88)]);
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), chunk('IDAT', deflateSync(Buffer.concat(Array(size).fill(row)))), chunk('IEND', Buffer.alloc(0))]);
}

/** PDF 里每一格现在写着什么（用收信程序装的那份 pdfjs：先跑过一次 worker 测试或在 workers/gmail 里 npm install）。 */
export async function pdfValues(bytes) {
  const need = createRequire(fileURLToPath(new URL('../workers/gmail/package.json', import.meta.url)));
  const { pathToFileURL } = await import('node:url');
  const { getDocument } = await import(pathToFileURL(need.resolve('pdfjs-dist/legacy/build/pdf.mjs')).href);
  const task = getDocument({ data: new Uint8Array(bytes), isEvalSupported: false, verbosity: 0 });
  try {
    const doc = await task.promise;
    const values = [];
    for (let i = 1; i <= doc.numPages; i++) {
      for (const a of await (await doc.getPage(i)).getAnnotations()) if (a.subtype === 'Widget' && typeof a.fieldValue === 'string' && a.fieldValue && a.fieldValue !== 'Off') values.push(a.fieldValue);
    }
    return values;
  } finally {
    await task.destroy();
  }
}

/** 一次走查的工具：seen 是开走之前就在两个邮箱里的信，之后的才算。 */
export function walker(io, { now = () => Date.now(), tag = `hw${Math.random().toString(36).slice(2, 7)}` } = {}) {
  const seen = new Set();
  let usd = 0;
  const fresh = async (inbox) => (await io.list(inbox)).filter((m) => !seen.has(m.message_id) && !String(m.from || '').includes(inbox));
  const w = {
    io,
    tag,
    get usd() { return usd; },
    async remember() {
      for (const inbox of [OWNER, VENDOR]) for (const m of await io.list(inbox)) seen.add(m.message_id);
    },
    /** 等一封符合 want 的新信；bad 认出“等错了”的信就当场停。 */
    async wait(what, inbox, want, { seconds, bad } = {}) {
      const began = now();
      const looked = new Set();
      while (now() - began < seconds * 1000) {
        for (const head of await fresh(inbox)) {
          if (looked.has(head.message_id)) continue;
          looked.add(head.message_id);
          const m = { ...head, ...(await io.get(inbox, head.message_id)) };
          const wrong = bad?.(m);
          if (wrong) throw new Error(`${what}：${wrong}\n落在 ${inbox} 的${landedIn(m)}\n主题：${m.subject}\n${textOf(m).slice(0, 2000)}`);
          if (want(m)) {
            seen.add(m.message_id);
            io.log(`  ✓ ${what}：${Math.round((now() - began) / 1000)} 秒，落在 ${inbox} 的${landedIn(m)}，主题 “${m.subject}”`);
            return m;
          }
        }
        await io.sleep(10_000);
      }
      throw new Error(`${what}：等了 ${seconds} 秒没有来`);
    },
    async ask(text, conversation) {
      const began = now();
      const r = await io.ask(text, conversation ? { conversation } : {});
      usd += r.cost_usd ?? 0;
      io.log(`  网站 AI 答了：${Math.round((now() - began) / 1000)} 秒，$${(r.cost_usd ?? 0).toFixed(3)}`);
      return r;
    },
    /** 停下时把两个邮箱里这次新到的信列出来。 */
    async leftovers() {
      for (const inbox of [OWNER, VENDOR]) for (const m of await fresh(inbox)) io.log(`  ${inbox} 的${landedIn(m)}：${m.from} “${m.subject}”`);
    },
  };
  return w;
}

const fromUs = (m) => String(m.from || '').toLowerCase().includes(TO);
const has = (m, s) => String(m.subject || '').toLowerCase().includes(s.toLowerCase());
const confirm = (to) => (m) => fromUs(m) && has(m, 'Please check:') && has(m, '[FG-SL-') && textOf(m).toLowerCase().includes(to.toLowerCase());
const draftSubject = (m) => String(m.subject).replace(/^.*?Please check:\s*/i, '').replace(/\s*\[FG-SL-[a-z0-9]+\]\s*$/i, '');

/** 第一封到了对方那里以后：对方回信反驳，等下一封的确认信，再回一个 YES，第二封寄到。 */
async function rebut(w, first) {
  await w.io.reply(VENDOR, first.message_id, 'We received your letter. We will not repair the gate latch. It is not our responsibility and we are not scheduling anything.');
  const next = await w.wait('下一封的确认信', OWNER, confirm(VENDOR), { seconds: 600, bad: (m) => (fromUs(m) && /: next step \[FG-ES-/i.test(m.subject) ? '没有给能回 YES 的下一封，只发了一封说明' : '') });
  await yes(w, next, VENDOR, '对方收到第二封信');
}

/** 在网页那条路上请它写信并寄给 to，返回寄到业主邮箱的确认信。 */
async function draftTo(w, to) {
  const r = await w.ask(`My name is Dana Testwell. I own Unit 4 at 418 Example Court in California (test ${w.tag}). The side gate latch outside my unit has been broken since last week and it will not close. The repair company is at ${to}. Please write a short letter asking them to fix it and to answer within 14 days, and send it for me. My email is ${OWNER}.`);
  if (r.steps && !r.steps.includes('send:draft')) throw new Error(`网站没有起草要寄的信（steps: ${r.steps.join(', ')}）\n回话：${r.reply}`);
  return w.wait('确认信', OWNER, confirm(to), { seconds: 180 });
}

async function yes(w, mail, to, what) {
  const subject = draftSubject(mail);
  await w.io.reply(OWNER, mail.message_id, 'yes');
  return w.wait(what, to, (m) => fromUs(m) && has(m, subject) && has(m, '[FG-ES-'), { seconds: 420 });
}

/** 回 STOP 取消这场会，等到取消的回信才算数。取消不掉就大声说，让人手动处理。 */
async function cancelMeeting(w, mail, invited) {
  try {
    await w.io.reply(OWNER, mail.message_id, 'stop');
    await w.wait('会议取消的回信', OWNER, (m) => fromUs(m) && has(m, 'board meeting') && /cancell?ed/i.test(m.subject), { seconds: 420 });
    if (invited) await w.wait('董事收到取消通知', VENDOR, (m) => fromUs(m) && has(m, 'Board meeting cancelled'), { seconds: 180 });
  } catch (e) {
    throw new Error(`！！会议没有确认取消掉：请在 ${OWNER} 里对这封信回 STOP：“${mail.subject}”（开会时间在 30 天以后，到那之前不会打电话）。\n${e.message}`);
  }
}

export const WALKS = {
  async meeting(w) {
    // 开会时间定在 30 天以后：就算取消这一步整个没跑成，也有一个月可以手动取消，到点之前不会打电话。
    const day = new Date(Date.now() + 30 * 864e5).toISOString().slice(0, 10);
    const isConfirm = (m) => fromUs(m) && has(m, 'Confirm your HOA board meeting') && has(m, '[FG-MY-');
    let mail, invited = false;
    try {
      const r = await w.ask(`My name is Dana Testwell. I am a director of Example Court Owners Association in California (test ${w.tag}). Our treasurer moved away and we need to change who can sign on the association's bank account. Please set up the board meeting for it on ${day} at 7:00 PM America/Los_Angeles. My email is ${OWNER}. The other director is ${VENDOR}.`);
      mail = await w.wait('开会的确认信', OWNER, isConfirm, { seconds: 180 }).catch((e) => { throw new Error(`${e.message}\n回话：${r.reply}`); });
      await w.io.reply(OWNER, mail.message_id, 'yes');
      await w.wait('董事收到邀请', VENDOR, (m) => fromUs(m) && has(m, 'Board meeting:') && has(m, '[FG-BM-'), { seconds: 420 });
      invited = true;
    } finally {
      // 停在半路也先取消：确认信可能在等超时以后才到，再找一遍。
      mail ??= await w.wait('补找确认信', OWNER, isConfirm, { seconds: 30 }).catch(() => undefined);
      if (mail) await cancelMeeting(w, mail, invited);
    }
  },

  async send(w) {
    await rebut(w, await yes(w, await draftTo(w, VENDOR), VENDOR, '对方收到第一封信'));
  },

  async mailsend(w) {
    await w.io.send(OWNER, `Broken side gate latch ${w.tag}`, `My name is Dana Testwell. I own Unit 4 at 418 Example Court in California. The side gate latch outside my unit has been broken since last week and it will not close. The repair company is at ${VENDOR}. Please write a short letter asking them to fix it and to answer within 14 days, and send it for me. My email is ${OWNER}.`);
    const mail = await w.wait('确认信', OWNER, confirm(VENDOR), { seconds: 600 });
    await rebut(w, await yes(w, mail, VENDOR, '对方收到第一封信'));
  },

  async photo(w) {
    const subject = `Photo record for a parked trailer ${w.tag}`;
    await w.io.send(OWNER, subject, `My name is Dana Testwell, my email is ${OWNER}, and I live at Unit 4, 418 Example Court in California. A trailer is parked across my assigned space. Please keep a dated photo record of it so I can add photos from my phone.`);
    const opened = await w.wait('照片记录开好的信', OWNER, (m) => fromUs(m) && /\/violation\/[^\s/]+\/photo/.test(textOf(m)), { seconds: 600, bad: (m) => (fromUs(m) && has(m, w.tag) && !/photo record is (now )?open/i.test(textOf(m)) ? '它回了话，但没有开照片记录' : '') });
    await w.wait('它对这封来信的回话', OWNER, (m) => fromUs(m) && has(m, w.tag), { seconds: 600 });
    const key = /\/violation\/([^\s/]+)\/photo/.exec(textOf(opened))[1];
    const image = png();
    const res = await w.io.fetch(`${SITE}/api/fretgone/violation/photo`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ key, image: image.toString('base64'), mime: 'image/png', note: `test photo ${w.tag}` }) });
    const saved = await res.json().catch(() => ({}));
    if (res.status !== 201 || !saved.id) throw new Error(`照片没传上去：${res.status} ${saved.error ?? ''}`);
    const back = await w.io.fetch(`${SITE}/api/fretgone/violation/photo?key=${enc(key)}&id=${enc(saved.id)}`);
    if (!back.ok || !Buffer.from(await back.arrayBuffer()).equals(image)) throw new Error(`传上去的照片读不回来：${back.status}`);
    w.io.log('  ✓ 照片传上去了，读回来一个字节不差');
    await w.wait('收到照片后的回话', OWNER, (m) => fromUs(m) && has(m, w.tag), { seconds: 600 });
  },

  async forms(w) {
    const hoa = 'Example Court Owners Association';
    const day = new Date(Date.now() - 60 * 864e5).toISOString().slice(0, 10);
    await w.io.send(OWNER, `Small claims forms for records ${w.tag}`, `My name is Dana Testwell and I own a unit in ${hoa} in California. On ${day} I asked the association in writing for its meeting minutes and its current budget, and it has not given me either one. Please fill in the small claims court forms for me and send them back.`);
    const got = await w.wait('带表格的回信', OWNER, (m) => fromUs(m) && has(m, w.tag), { seconds: 600, bad: (m) => (fromUs(m) && has(m, w.tag) && !m.attachments?.length ? '回信没有附件' : '') });
    const all = [];
    for (const a of got.attachments || []) {
      if (!/\.pdf$/i.test(a.filename || '')) continue;
      const bytes = await w.io.attachment(OWNER, got.message_id, a.attachment_id);
      const values = await pdfValues(bytes).catch((e) => { throw new Error(`附件 ${a.filename} 打不开：${e.message}`); });
      w.io.log(`  ✓ ${a.filename} 打得开，填了 ${values.length} 格`);
      all.push(...values);
    }
    const lack = [hoa, 'Dana Testwell'].filter((want) => !all.some((v) => v.toLowerCase().includes(want.toLowerCase())));
    if (lack.length) throw new Error(`表里没有写上：${lack.join('、')}\n表里的值：${all.join(' | ').slice(0, 1500)}`);
    if (!/our server/i.test(textOf(got))) throw new Error('信里没说表格是在我们服务器上填的');
    w.io.log('  ✓ 小区名和本人名字都在表上');
  },

  async bounce(w) {
    // AgentMail 对不存在的地址照单全收、不退信；example.com 声明了不收信，一定退（2026-12-27）。
    const nobody = `fg-nobody-${w.tag}@example.com`;
    const mail = await draftTo(w, nobody);
    await w.io.reply(OWNER, mail.message_id, 'yes');
    const note = await w.wait('退信通知', OWNER, (m) => fromUs(m) && has(m, 'Not delivered:') && textOf(m).includes(nobody), { seconds: 900 });
    if (!/stopped counting/i.test(textOf(note))) throw new Error('退信通知没说已经停了倒计时');
  },
};

export async function walk(names, io = mailIo, more = {}) {
  const unknown = names.filter((n) => !WALKS[n]);
  if (unknown.length) throw new Error(`没有这条走法：${unknown.join(' ')}。有：${Object.keys(WALKS).join(' ')}`);
  const now = more.now ?? (() => Date.now());
  const began = now();
  let usd = 0;
  let failed = '';
  for (const name of names) {
    const w = walker(io, more);
    const at0 = now();
    io.log(`\n== ${name}（记号 ${w.tag}）`);
    try {
      await w.remember();
      await WALKS[name](w);
      io.log(`== ${name} 通过，${Math.round((now() - at0) / 1000)} 秒，网页对话花费 $${w.usd.toFixed(3)}`);
    } catch (e) {
      failed = name;
      io.log(`== ${name} 没过，${Math.round((now() - at0) / 1000)} 秒\n${e.message}`);
      io.log('这次新到、没认领的信：');
      await w.leftovers().catch((x) => io.log(`  列不出来：${x.message}`));
    }
    usd += w.usd;
    if (failed) break;
  }
  io.log(`\n${failed ? `停在 ${failed}` : '全部通过'}。一共 ${Math.round((now() - began) / 1000)} 秒，网页对话花费 $${usd.toFixed(3)}（邮件来的那几轮网站不往外报花费，没算在里面）。`);
  return { failed, usd };
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const names = process.argv.slice(2);
  const { failed } = await walk(names.length ? names : Object.keys(WALKS)).catch((e) => { console.error(e.message); return { failed: true }; });
  process.exitCode = failed ? 1 : 0;
}
