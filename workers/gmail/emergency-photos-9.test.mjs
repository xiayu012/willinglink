// 需求 #9（demo1213）：开关 fr_9_attach_photo_report 打开同一套报修照片流程，并提醒业主附照片。默认关。
import assert from 'node:assert/strict';
import { FEATURE_DEFAULTS } from './self-serve.mjs';
import { PHOTO_FEATURE, PHOTO_FEATURE_9, handleEmergencyReportMail, photoPromptOn, photosOn, reportBodyTemplate } from './emergency-repair.mjs';

delete process.env.FRETGONE_AI_CALLS;
delete process.env.AI_GATEWAY_API_KEY;

assert.equal(PHOTO_FEATURE_9, 'fr_9_attach_photo_report');
assert.equal(FEATURE_DEFAULTS.fr_9_attach_photo_report, false);

// 写好的报修信：开关关着和以前一字不差；开着多一行，没有方括号
assert.equal(reportBodyTemplate(), 'What is happening: \nWhere (unit or area): \nYour phone: ');
assert.equal(reportBodyTemplate({ photos: false }), reportBodyTemplate());
assert.equal(reportBodyTemplate({ photos: true }), 'What is happening: \nWhere (unit or area): \nYour phone: \nPhotos: attach them to this email.');
assert.doesNotMatch(reportBodyTemplate({ photos: true }), /[[\]]/);

const photos = [{ filename: 'leak.jpg', contentType: 'image/jpeg', bytes: Buffer.from('fake-jpeg') }];

function fakeDb(enabled) {
  const reports = [];
  const plan = { reference: 'demo1213', community: 'Maple Court', address: '12 Elm St', cap: 1500, status: 'active', vendors: ['Plumbing / water leak: Harbor Plumbing, 410-555-0199, dispatch@harbor.test'], next_report: 1 };
  const featureReads = [];
  const db = (strings, ...v) => {
    const q = strings.join('?').replace(/\s+/g, ' ').trim();
    if (q.startsWith('select enabled from fretgone.community_feature')) {
      featureReads.push(`${v[0]}:${v[1]}`);
      return Promise.resolve(v[0] === 'demo1213' && enabled.includes(v[1]) ? [{ enabled: true }] : []);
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

// 开关读的是这个小区自己的
{
  const f = fakeDb([PHOTO_FEATURE_9]);
  assert.equal(await photoPromptOn(f.db, 'demo1213'), true);
  assert.equal(await photosOn(f.db, 'demo1213'), true);
  assert.equal(await photoPromptOn(f.db, 'other1234'), false);
  assert.equal(await photosOn(f.db, 'other1234'), false);
  assert.ok(f.featureReads.includes(`demo1213:${PHOTO_FEATURE_9}`));
  assert.equal(await photosOn(fakeDb([]).db, 'demo1213'), false);
  assert.equal(await photosOn(fakeDb([PHOTO_FEATURE]).db, 'demo1213'), true); // 需求 #6 的开关照旧
  // 查库出错就当没开
  const broken = () => Promise.reject(new Error('db down'));
  assert.equal(await photoPromptOn(broken, 'demo1213'), false);
  assert.equal(await photosOn(broken, 'demo1213'), false);
}

async function run(enabled) {
  const f = fakeDb(enabled);
  const sent = [];
  const deps = { db: f.db, mailbox: 'contact@fretgone.com', replyText: (b) => b, sendPlain: async (to, mail) => { sent.push({ to, ...mail }); } };
  await handleEmergencyReportMail({ ref: 'demo1213', number: null, body: 'What is happening: water leaking through ceiling\nWhere (unit or area): 3B\nYour phone: 410-555-0123\nPhotos: attach them to this email.', sender: 'owner@example.com', photos }, deps);
  return sent;
}

{
  // 只开 #9：照片随派工信给修理公司、随抄送给董事，回执告诉业主能补发
  const sent = await run([PHOTO_FEATURE_9]);
  const vendor = sent.find(m => m.to === 'dispatch@harbor.test');
  assert.equal(vendor.attachments, photos);
  assert.match(vendor.body, /The owner sent a photo\. It is attached\.\n\nMaple Court board$/);
  assert.doesNotMatch(vendor.body + vendor.subject, /FretGone/);
  assert.equal(sent.find(m => m.to === 'pat@example.com').attachments, photos);
  const owner = sent.find(m => m.to === 'owner@example.com');
  assert.equal(owner.attachments, undefined);
  assert.match(owner.body, /You can attach photos\./);
}

{
  // 两个开关都关：和以前一样，不带附件、不提照片
  const sent = await run([]);
  assert.ok(sent.length >= 3);
  for (const m of sent) {
    assert.equal(m.attachments, undefined);
    assert.doesNotMatch(m.body, /attached|attach photos/i);
  }
}

console.log('emergency-photos-9 tests passed');
