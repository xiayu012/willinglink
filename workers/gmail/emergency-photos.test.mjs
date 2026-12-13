// 需求 #6：业主报漏水时附的照片随派工信转给修理公司（开关 fr_6_attach_photo_report，默认关）。
import assert from 'node:assert/strict';
import { FEATURE_DEFAULTS } from './self-serve.mjs';
import { MAX_PHOTOS, PHOTO_FEATURE, handleEmergencyReportMail, loadPhotos, photoFileName, pickPhotoParts, withPhotos, withPhotoTip } from './emergency-repair.mjs';

delete process.env.FRETGONE_AI_CALLS;
delete process.env.AI_GATEWAY_API_KEY;

assert.equal(PHOTO_FEATURE, 'fr_6_attach_photo_report');
assert.equal(FEATURE_DEFAULTS.fr_6_attach_photo_report, false);

// 只挑图片、不超大、最多 5 张
const img = (i, extra = {}) => ({ attachmentId: `a${i}`, filename: `IMG ${i}.JPG`, mimeType: 'image/jpeg', declaredSize: 1000, ...extra });
assert.deepEqual(pickPhotoParts([img(1), { ...img(2), mimeType: 'application/pdf' }, img(3, { declaredSize: 9e6 })]).map(p => p.attachmentId), ['a1']);
assert.equal(pickPhotoParts(Array.from({ length: 8 }, (_, i) => img(i))).length, MAX_PHOTOS);

// 文件名要过发信程序的安全检查
const SAFE = /^[A-Za-z0-9][A-Za-z0-9._-]{0,99}$/;
assert.equal(photoFileName('IMG 1.JPG', 0, 'image/jpeg'), 'IMG-1.JPG');
assert.equal(photoFileName('../../漏水', 1, 'image/png'), 'photo-2.png');
assert.equal(photoFileName('', 0, 'image/heic'), 'photo-1.heic');
assert.ok(SAFE.test(photoFileName(`${'x'.repeat(300)}.jpg`, 0, 'image/jpeg')));

// 下载：内嵌的直接用，其它按 attachmentId 下载；空的跳过
const data = Buffer.from('fake-jpeg').toString('base64url');
const asked = [];
const photos = await loadPhotos([img(1), img(2, { inlineData: data }), img(3)], async (id) => { asked.push(id); return id === 'a3' ? '' : data; });
assert.deepEqual(asked, ['a1', 'a3']);
assert.equal(photos.length, 2);
assert.deepEqual(photos[0], { filename: 'IMG-1.JPG', contentType: 'image/jpeg', bytes: Buffer.from('fake-jpeg') });

// 附照片的信：落款前一句，落款不变
const w = withPhotos({ subject: 's', body: 'Emergency job: Water leak\n\nReply YES to take it, or NO.\n\nMaple Court board' }, photos);
assert.equal(w.body, 'Emergency job: Water leak\n\nReply YES to take it, or NO.\n\nThe owner sent 2 photos. They are attached.\n\nMaple Court board');
assert.equal(w.attachments, photos);
assert.match(withPhotos({ body: 'a\n\nFretGone' }, photos.slice(0, 1)).body, /The owner sent a photo\. It is attached\.\n\nFretGone$/);
const same = { body: 'a\n\nFretGone' };
assert.equal(withPhotos(same, []), same);
assert.match(withPhotoTip({ body: 'Reply here to add details.\n\nFretGone' }).body, /^Reply here to add details\. You can attach photos\./);

// 整条流程：开关开 / 关各跑一遍
function fakeDb({ on }) {
  const reports = [];
  const plan = { reference: 'demo1213', community: 'Maple Court', address: '12 Elm St', cap: 1500, status: 'active', vendors: ['Plumbing / water leak: Harbor Plumbing, 410-555-0199, dispatch@harbor.test'], next_report: 1 };
  const featureReads = [];
  const db = (strings, ...v) => {
    const q = strings.join('?').replace(/\s+/g, ' ').trim();
    if (q.startsWith('select enabled from fretgone.community_feature')) {
      featureReads.push(`${v[0]}:${v[1]}`);
      return Promise.resolve(v[1] === PHOTO_FEATURE && on ? [{ enabled: true }] : []);
    }
    if (q.startsWith('select * from fretgone.emergency_plan ')) return Promise.resolve([plan]);
    if (q.startsWith('select email, name, phone, position, vote')) return Promise.resolve([{ email: 'pat@example.com', name: 'Pat Kim', position: 1 }]);
    if (q.startsWith('select reference from fretgone.emergency_owner')) return Promise.resolve(v[0] === 'owner@example.com' ? [{ reference: 'demo1213' }] : []);
    if (q.startsWith('update fretgone.emergency_plan set next_report')) return Promise.resolve([{ n: plan.next_report++ }]);
    if (q.startsWith('insert into fretgone.emergency_report')) { reports.push({ reference: v[0], number: v[1], reporter_email: v[2], status: v[6], vendor_name: v[7], vendor_email: v[8], taken_by: null }); return Promise.resolve([]); }
    if (q.startsWith('select * from fretgone.emergency_report')) return Promise.resolve(reports.filter(r => r.number === v[1]).map(r => ({ ...r })));
    if (q.startsWith('insert into fretgone.funnel_event')) return Promise.resolve([]);
    throw new Error(`unexpected query: ${q}`);
  };
  return { db, featureReads };
}

async function run(on) {
  const f = fakeDb({ on });
  const sent = [];
  const deps = { db: f.db, mailbox: 'contact@fretgone.com', replyText: (b) => b, sendPlain: async (to, mail) => { sent.push({ to, ...mail }); } };
  await handleEmergencyReportMail({ ref: 'demo1213', number: null, body: 'What is happening: water leaking through ceiling\nWhere (unit or area): 3B\nYour phone: 410-555-0123', sender: 'owner@example.com', photos }, deps);
  const first = [...sent];
  sent.length = 0;
  // 业主在报修单里只发照片、不写字
  await handleEmergencyReportMail({ ref: 'demo1213', number: 1, body: '', sender: 'owner@example.com', photos }, deps);
  return { first, reply: [...sent], featureReads: f.featureReads };
}

{
  const { first, reply, featureReads } = await run(true);
  assert.ok(featureReads.includes(`demo1213:${PHOTO_FEATURE}`));
  const vendor = first.find(m => m.to === 'dispatch@harbor.test');
  assert.equal(vendor.attachments, photos);
  assert.match(vendor.body, /The owner sent 2 photos\. They are attached\.\n\nMaple Court board$/);
  assert.doesNotMatch(vendor.body + vendor.subject, /FretGone/); // 对修理公司不报我们的名字
  const director = first.find(m => m.to === 'pat@example.com');
  assert.equal(director.attachments, photos);
  const owner = first.find(m => m.to === 'owner@example.com');
  assert.equal(owner.attachments, undefined); // 业主自己的照片不再寄回给他
  assert.match(owner.body, /Reply here to add details\. You can attach photos\./);
  // 只有照片的补充也转给修理公司
  assert.equal(reply.length, 1);
  assert.equal(reply[0].to, 'dispatch@harbor.test');
  assert.equal(reply[0].attachments, photos);
  assert.match(reply[0].body, /Photos of the problem\.[\s\S]*The owner sent 2 photos\. They are attached\./);
}

{
  // 开关关着：和以前一模一样，不带附件、不提照片；只有照片没有字的补充不转
  const { first, reply } = await run(false);
  assert.ok(first.length >= 3);
  for (const m of first) {
    assert.equal(m.attachments, undefined);
    assert.doesNotMatch(m.body, /photo/i);
  }
  assert.deepEqual(reply, []);
}

console.log('emergency-photos tests passed');
