// 走查脚本对着一套假邮箱、假网站走一遍（真邮件要钥匙，只在电脑上跑）。表格用真的官方原件填。
import assert from 'node:assert/strict';
import { filingFormValues } from '../workers/gmail/court-form-values.mjs';
import { formAttachments } from '../workers/gmail/hand-forms.mjs';
import { landedIn, OWNER, pdfValues, png, VENDOR, walk, WALKS } from './hand-walk.mjs';

const values = filingFormValues({ hoa_name: 'Example Court Owners Association', records: ['meeting minutes'], request_sent_on: '2026-10-01', final_sent_on: '', final_due: '' });
// 名字是 fill-form.ts 另外写上的，这里照样补一格。
values.sc100['SC-100[0].Page2[0].PxCaption[0].Plaintiff[0]'] = 'Dana Testwell';
const made = await formAttachments([{ file: 'sc100.pdf', name: 'SC100.pdf', title: 'SC-100', values: { ...values.sc100 }, todo: '' }]);
const filled = await pdfValues(made.attachments[0].bytes);
assert.ok(filled.some((v) => v.includes('Example Court Owners Association')), filled.join('|'));
assert.equal(png().subarray(1, 4).toString(), 'PNG');
assert.equal(landedIn({ labels: ['SPAM'] }), '垃圾邮件箱');

// 假的世界：发给网站的信和回的 YES，立刻换来该来的那封。
function world({ forms = made.attachments, silent = false } = {}) {
  const boxes = { [OWNER]: [], [VENDOR]: [] };
  const files = new Map();
  const out = [];
  let id = 0, clock = 0, drafts = 0, photo;
  const put = (inbox, subject, text, more = {}) => boxes[inbox].push({ message_id: `m${++id}`, from: 'FretGone <contact@fretgone.com>', subject, text, labels: ['received', ...(drafts % 2 ? ['spam'] : [])], ...more });
  const asked = new Map();
  const confirm = (to, subject) => { drafts++; put(OWNER, `Please check: ${subject} [FG-SL-abc${drafts}]`, `Here is your letter to ${to}.`); };
  const io = {
    list: async (inbox) => [...boxes[inbox]].map(({ text, attachments, ...head }) => head),
    get: async (inbox, mid) => boxes[inbox].find((m) => m.message_id === mid),
    send: async (inbox, subject) => {
      if (silent) return;
      if (subject.startsWith('Broken side gate latch')) {
        asked.set('last', VENDOR); asked.set('vendor', VENDOR);
        confirm(VENDOR, 'Gate latch');
      } else if (subject.startsWith('Photo record')) {
        put(OWNER, 'Your photo record is open [FG-VC-x]', 'Take a photo: https://fretgone.com/violation/KEY123/photo');
        put(OWNER, `Re: ${subject}`, 'Your photo record is open.');
        photo = () => put(OWNER, `Re: ${subject}`, 'We added your photo.');
      } else {
        const list = forms.map((f, i) => { files.set(`a${i}`, f.bytes); return { attachment_id: `a${i}`, filename: f.filename }; });
        put(OWNER, `Re: ${subject}`, 'Filled in on our server with what you told us.', { attachments: list });
      }
    },
    reply: async (inbox, mid, text) => {
      const m = boxes[inbox].find((x) => x.message_id === mid);
      if (inbox === VENDOR) return confirm(VENDOR, 'Gate latch, second letter');
      const to = asked.get(m.subject.includes('second') ? 'vendor' : 'last');
      if (text !== 'yes') return;
      if (to.startsWith('fg-nobody-')) put(OWNER, 'Not delivered: Gate latch', `did not reach ${to}. We have stopped counting the days.`);
      else put(VENDOR, `${m.subject.replace(/^Please check: | \[FG-SL-.*$/g, '')} [FG-ES-zz${drafts}]`, 'Please fix it.');
    },
    attachment: async (inbox, mid, aid) => files.get(aid),
    ask: async (text) => {
      const to = /repair company is at (\S+?)\./.exec(text.replace(/agentmail\.to/g, 'agentmail_to'))[1].replace('agentmail_to', 'agentmail.to');
      asked.set('last', to); asked.set('vendor', VENDOR);
      confirm(to, 'Gate latch');
      return { steps: ['send:draft'], cost_usd: 0.02, reply: 'ok' };
    },
    fetch: async (url, init) => {
      if (init?.method === 'POST') { const b = JSON.parse(init.body); assert.equal(b.key, 'KEY123'); files.set('photo', Buffer.from(b.image, 'base64')); photo(); return { status: 201, json: async () => ({ ok: true, id: 'p1' }) }; }
      return { ok: true, arrayBuffer: async () => files.get('photo') };
    },
    sleep: async (ms) => { clock += ms; },
    log: (l) => out.push(l),
  };
  return { io, out, now: () => clock };
}

const good = world();
const done = await walk(Object.keys(WALKS), good.io, { now: good.now });
assert.equal(done.failed, '', good.out.join('\n'));
assert.equal(done.usd.toFixed(2), '0.04');
assert.match(good.out.join('\n'), /落在 fg-owner1@agentmail\.to 的垃圾邮件箱/);
// 附件里没有该有的值：停在 forms，后面的不走。
const empty = world({ forms: (await formAttachments([{ file: 'fw001.pdf', name: 'FW-001.pdf', title: 'FW-001', values: {} }])).attachments });
assert.equal((await walk(['forms', 'bounce'], empty.io, { now: empty.now })).failed, 'forms');
assert.ok(!empty.out.join('\n').includes('== bounce'));
// 什么都没回：按秒数停下。
const quiet = world({ silent: true });
assert.equal((await walk(['photo'], quiet.io, { now: quiet.now })).failed, 'photo');
assert.match(quiet.out.join('\n'), /没有来/);
await assert.rejects(walk(['nope'], good.io), /没有这条走法/);
console.log('hand walk test passed');
