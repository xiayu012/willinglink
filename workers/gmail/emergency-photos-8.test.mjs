// 需求 #8：业主或董事报漏水时附照片（开关 fr_8_attach_photo_report，默认关）。
import assert from 'node:assert/strict';
import { FEATURE_DEFAULTS } from './self-serve.mjs';
import { PHOTO_FEATURE, PHOTO_FEATURE_8, directorPhotosToVendor, handleEmergencyReportMail, openDirectReportWithPhotos } from './emergency-repair.mjs';

delete process.env.FRETGONE_AI_CALLS;
delete process.env.AI_GATEWAY_API_KEY;

assert.equal(PHOTO_FEATURE_8, 'fr_8_attach_photo_report');
assert.equal(FEATURE_DEFAULTS.fr_8_attach_photo_report, false);

const photos = [
  { filename: 'leak-1.jpg', contentType: 'image/jpeg', bytes: Buffer.from('a') },
  { filename: 'leak-2.jpg', contentType: 'image/jpeg', bytes: Buffer.from('b') },
];
const plan0 = { reference: 'demo1213', community: 'Maple Court', address: '12 Elm St', cap: 1500, status: 'active', vendors: ['Plumbing / water leak: Harbor Plumbing, 410-555-0199, dispatch@harbor.test'] };

// 给修理公司的信：短句、不报我们的名字、没有方括号、董事会落款
{
  const m = directorPhotosToVendor('demo1213', 4, plan0, { name: 'Pat Kim' }, 'Water is under the sink.', photos);
  assert.equal(m.attachments, photos);
  assert.equal(m.body, 'Pat Kim sent 2 photos of the problem.\nThey are attached.\n\nWater is under the sink.\n\nReply here to answer.\n\nMaple Court board');
  assert.doesNotMatch(m.body + m.subject, /FretGone/);
  assert.doesNotMatch(m.body, /[[\]]/);
  assert.match(m.subject, /^Emergency #4: photos from the board/);
  assert.match(directorPhotosToVendor('demo1213', 4, plan0, { name: '' }, '', photos.slice(0, 1)).body, /^A board director sent a photo of the problem\.\nIt is attached\.\n\nReply here/);
}

function fakeDb({ on6 = false, on8 = false, reports = [], inbox = [] } = {}) {
  const plan = { ...plan0, next_report: 1 };
  const featureReads = [];
  const db = (strings, ...v) => {
    const q = strings.join('?').replace(/\s+/g, ' ').trim();
    if (q.startsWith('select enabled from fretgone.community_feature')) {
      featureReads.push(`${v[0]}:${v[1]}`);
      const on = (v[1] === PHOTO_FEATURE && on6) || (v[1] === PHOTO_FEATURE_8 && on8);
      return Promise.resolve(on ? [{ enabled: true }] : []);
    }
    if (q.startsWith('select * from fretgone.emergency_plan ')) return Promise.resolve([plan]);
    if (q.startsWith('select email, name, phone, position, vote')) return Promise.resolve([{ email: 'pat@example.com', name: 'Pat Kim', position: 1 }, { email: 'lee@example.com', name: 'Lee Wu', position: 2 }]);
    if (q.startsWith('select reference from fretgone.emergency_owner')) return Promise.resolve(['owner@example.com', 'pat@example.com'].includes(v[0]) ? [{ reference: 'demo1213' }] : []);
    if (q.startsWith('update fretgone.emergency_plan set next_report')) return Promise.resolve([{ n: plan.next_report++ }]);
    if (q.startsWith('insert into fretgone.emergency_report')) { reports.push({ reference: v[0], number: v[1], reporter_email: v[2], status: v[6], vendor_name: v[7], vendor_email: v[8], taken_by: null }); return Promise.resolve([]); }
    if (q.startsWith('select * from fretgone.emergency_report')) return Promise.resolve(reports.filter(r => r.number === v[1]).map(r => ({ ...r })));
    if (q.startsWith("update fretgone.emergency_report set status='taken'")) {
      const r = reports.find(x => x.number === v[2] && !x.taken_by);
      if (!r) return Promise.resolve([]);
      r.status = 'taken'; r.taken_by = v[0];
      return Promise.resolve([{ number: r.number }]);
    }
    if (q.startsWith('update fretgone.emergency_inbox set processed_at=now()')) {
      const row = inbox.filter(x => x.sender === v[0] && x.reference === v[1] && x.channel === 'email' && !x.processed).pop();
      if (!row) return Promise.resolve([]);
      row.processed = true;
      return Promise.resolve([{ id: row.id, text: row.text }]);
    }
    if (q.startsWith('update fretgone.emergency_inbox set processed_at=null')) { inbox.find(x => x.id === v[0]).processed = false; return Promise.resolve([]); }
    if (q.startsWith('insert into fretgone.funnel_event')) return Promise.resolve([]);
    throw new Error(`unexpected query: ${q}`);
  };
  return { db, featureReads, reports, inbox };
}

const deps = (db, sent) => ({ db, mailbox: 'contact@fretgone.com', replyText: (b) => b, sendPlain: async (to, mail) => { sent.push({ to, ...mail }); } });
const REPORT = 'What is happening: water leaking through ceiling\nWhere (unit or area): 3B\nYour phone: 410-555-0123';

// 董事在报修单里补照片（也可同时 TAKE）
async function directorReply(flags, body) {
  const f = fakeDb({ ...flags, reports: [{ reference: 'demo1213', number: 1, reporter_email: 'owner@example.com', status: 'dispatched', vendor_name: 'Harbor Plumbing', vendor_email: 'dispatch@harbor.test', taken_by: null }] });
  const sent = [];
  await handleEmergencyReportMail({ ref: 'demo1213', number: 1, body, sender: 'pat@example.com', photos }, deps(f.db, sent));
  return { sent, f };
}
{
  const { sent, f } = await directorReply({ on8: true }, 'Here is what it looks like.');
  assert.ok(f.featureReads.includes(`demo1213:${PHOTO_FEATURE_8}`));
  assert.equal(sent.length, 1);
  assert.equal(sent[0].to, 'dispatch@harbor.test');
  assert.equal(sent[0].attachments, photos);
  assert.match(sent[0].body, /^Pat Kim sent 2 photos of the problem\.[\s\S]*Here is what it looks like\.[\s\S]*Maple Court board$/);
}
{
  // TAKE + 照片：照片转给修理公司，TAKE 照常生效；TAKE 这个词不当成要转的话
  const { sent } = await directorReply({ on8: true }, 'TAKE');
  const vendor = sent.find(m => m.to === 'dispatch@harbor.test');
  assert.equal(vendor.attachments, photos);
  assert.doesNotMatch(vendor.body, /TAKE/);
  assert.ok(sent.some(m => m.to === 'owner@example.com'));
  assert.ok(sent.some(m => m.to === 'lee@example.com'));
}
{
  // 开关关着（只开了 #6 或都关）：董事的照片不转，和以前一样
  for (const flags of [{}, { on6: true }]) {
    const { sent } = await directorReply(flags, 'Here is what it looks like.');
    assert.deepEqual(sent, []);
    const take = await directorReply(flags, 'TAKE');
    assert.ok(take.sent.every(m => m.attachments === undefined && !/photo/i.test(m.body)));
    assert.ok(!take.sent.some(m => m.to === 'dispatch@harbor.test'));
  }
}

// 董事自己报修并附照片
async function directorReport(flags) {
  const f = fakeDb(flags);
  const sent = [];
  await handleEmergencyReportMail({ ref: 'demo1213', number: null, body: REPORT, sender: 'pat@example.com', photos }, deps(f.db, sent));
  return sent;
}
{
  const sent = await directorReport({ on8: true });
  const vendor = sent.find(m => m.to === 'dispatch@harbor.test');
  assert.equal(vendor.attachments, photos);
  assert.match(vendor.body, /A board director sent 2 photos\. They are attached\.\n\nMaple Court board$/);
  assert.equal(sent.find(m => m.to === 'lee@example.com').attachments, photos);
}
{
  const sent = await directorReport({});
  assert.ok(sent.length >= 3);
  for (const m of sent) { assert.equal(m.attachments, undefined); assert.doesNotMatch(m.body, /photo/i); }
}
{
  // 只开 #6：和 #6 上线时一模一样（仍说 The owner）
  const sent = await directorReport({ on6: true });
  assert.match(sent.find(m => m.to === 'dispatch@harbor.test').body, /The owner sent 2 photos/);
}

// 只开 #8 也转业主在报修单里补的照片
{
  const f = fakeDb({ on8: true, reports: [{ reference: 'demo1213', number: 1, reporter_email: 'owner@example.com', status: 'dispatched', vendor_name: 'Harbor Plumbing', vendor_email: 'dispatch@harbor.test', taken_by: null }] });
  const sent = [];
  await handleEmergencyReportMail({ ref: 'demo1213', number: 1, body: '', sender: 'owner@example.com', photos }, deps(f.db, sent));
  assert.equal(sent.length, 1);
  assert.equal(sent[0].attachments, photos);
}

// 业主不带编号直接发给我们的报修邮件带照片
const parts = [{ attachmentId: 'a1', filename: 'IMG 1.JPG', mimeType: 'image/jpeg', declaredSize: 100 }];
const download = async () => Buffer.from('fake-jpeg').toString('base64url');
async function direct(flags, inbox) {
  const f = fakeDb({ ...flags, inbox });
  const sent = [];
  const ok = await openDirectReportWithPhotos({ db: f.db, ref: 'demo1213', sender: 'owner@example.com', parts, download, sendPlain: async (to, mail) => { sent.push({ to, ...mail }); } });
  return { ok, sent, f };
}
const inboxRow = () => [{ id: 7, channel: 'email', sender: 'owner@example.com', reference: 'demo1213', text: 'Water leaking from ceiling in unit 3B. Call 410-555-0123', processed: false }];
{
  const inbox = inboxRow();
  const { ok, sent, f } = await direct({ on8: true }, inbox);
  assert.equal(ok, true);
  assert.equal(inbox[0].processed, true);
  assert.equal(f.reports.length, 1);
  const vendor = sent.find(m => m.to === 'dispatch@harbor.test');
  assert.equal(vendor.attachments.length, 1);
  assert.match(vendor.body, /The owner sent a photo\. It is attached\.\n\nMaple Court board$/);
  assert.match(sent.find(m => m.to === 'owner@example.com').body, /You can attach photos\./);
}
{
  // 开关关着、或只开了 #6：不认领收件箱，照旧由收件箱派工
  for (const flags of [{}, { on6: true }]) {
    const inbox = inboxRow();
    const { ok, sent } = await direct(flags, inbox);
    assert.equal(ok, false);
    assert.equal(inbox[0].processed, false);
    assert.deepEqual(sent, []);
  }
  // 没有照片附件、或收件箱已经处理过：也不动
  const f = fakeDb({ on8: true, inbox: inboxRow() });
  assert.equal(await openDirectReportWithPhotos({ db: f.db, ref: 'demo1213', sender: 'owner@example.com', parts: [{ ...parts[0], mimeType: 'application/pdf' }], download, sendPlain: async () => {} }), false);
  assert.equal((await direct({ on8: true }, [])).ok, false);
}

console.log('emergency-photos-8 tests passed');
