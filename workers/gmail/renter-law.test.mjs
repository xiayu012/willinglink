import assert from 'node:assert/strict';
import { SWEEPS } from './law-sweeps.mjs';
import { letterText, parseDirectFineLetter } from './fine-dispute.mjs';
import { LANDLORD_STATES, OWNER_ASK, RENTER_FINE_STATES, ownerLine, renterFineLines } from './renter-law.mjs';

// 信里引的州和扫查记录里“有”的州一致：没读过原文的州不会混进信里。
const has = (word) => Object.entries(SWEEPS.find((s) => s.topic.includes(word)).where).filter(([, w]) => w.has).map(([j]) => j).sort();
assert.deepEqual([...RENTER_FINE_STATES].sort(), has('租客或住客的行为罚款前'));
assert.deepEqual([...LANDLORD_STATES].sort(), has('房东必须书面告诉租客'));

// 只有租客的信才引，业主的信不变；罚款清单照样认得出来
{
  const nv = { state: 'Nevada', kind: 'hoa', fines: ['A fine for a dying bush'] };
  const t = letterText({ ...nv, renter: true });
  assert.match(t, /If NRS 116\.31031\(4\)\(b\) applies to this association, .* to the unit's owner and, if different, to the person to be fined/);
  assert.match(t, /If none was sent, please withdraw that fine/);
  assert.deepEqual(parseDirectFineLetter(t).fines, nv.fines);
  assert.doesNotMatch(letterText(nv), /116\.31031\(4\)\(b\)/);
  assert.match(letterText({ ...nv, renter: true, noticeOnly: true }), /Before anything is charged to me, please send that notice to me/);
}
// 只管一种住宅的州，另一种不引；没读到的州没有这一段；威斯康星是罚后通知，不要求从头来
assert.deepEqual(renterFineLines('Hawaii', false), []);
assert.deepEqual(renterFineLines('Alabama', true), []);
assert.deepEqual(renterFineLines('Texas', false), []);
assert.doesNotMatch(renterFineLines('Wisconsin', true).join(' '), /withdraw|hearing/);

// 问业主是谁：有法的州带法，没有的只问；都放得进单子的一行（500 字符），不断言房东违法
for (const s of LANDLORD_STATES) {
  const line = ownerLine(s);
  assert.ok(line.startsWith(OWNER_ASK) && line.length <= 500 && /If our lease is covered by /.test(line), s);
  assert.doesNotMatch(line, /violat|illegal|penalt/i, s);
}
assert.equal(ownerLine('Tennessee'), OWNER_ASK);
assert.equal(ownerLine(''), OWNER_ASK);
console.log('renter law ok');
