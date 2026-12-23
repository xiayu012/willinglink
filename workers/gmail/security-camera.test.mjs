import assert from 'node:assert/strict';
import { changeRequestLetter } from './change-request.mjs';
import { FEE_STATES, feeLines } from './fee-before-hearing.mjs';
import { fineRule } from './fine-dispute-states.mjs';
import { letterText, parseDirectFineLetter } from './fine-dispute.mjs';
import { JURISDICTIONS, SWEEPS } from './law-sweeps.mjs';
import { aboutOwnCamera, cameraLines, CAMERA_STATES } from './security-camera.mjs';
import { violationResponseLetter } from './violation-response.mjs';

const today = '2026-12-23';
const sweep = (/** @type {string} */ start) => SWEEPS.find((s) => s.topic.startsWith(start)).where;
const cam = sweep('业主自己装的安防摄像头');
const fee = sweep('听证或裁定之前');
const fines = ['Notice to remove my doorbell camera, 2026-11-02'];

for (const s of ['the camera above my front door', 'a Wyze security cam over the carport', 'my video doorbell', 'courtesy notice to remove the camera above my front door because its cables show', 'two doorbell cameras']) assert.ok(aboutOwnCamera(s), s);
for (const s of ['weeds in my front yard', 'trash bins, caught on camera', 'parking on the grass, seen on the HOA security camera', 'my campfire', 'speeding recorded by the gate camera', 'damage to the association\'s camera', '']) assert.ok(!aboutOwnCamera(s), s);

// 表和扫查记录一致；没有这条法的辖区一个字不多；公寓不引只管独栋的法
for (const s of JURISDICTIONS) for (const condo of [false, true]) {
  const kind = condo ? 'condo' : 'hoa';
  assert.equal(Boolean(cam[s].has), CAMERA_STATES.includes(s), s);
  assert.equal(Boolean(fee[s].has), FEE_STATES.includes(s) || s === 'Arizona', s);
  const vr = violationResponseLetter({ about: 'my security camera', state: s, condo, today });
  const fd = fineRule(s, kind) ? letterText({ state: s, kind, fines, noticeOnly: true, hoaName: 'Lakeview' }) : '';
  for (const l of [vr, fd].filter(Boolean)) {
    assert.doesNotMatch(l, /undefined|\.\.|\[/, `${s} ${kind}`);
    assert.equal(l.includes('would settle it with the camera still in place'), s === 'Utah' || (s === 'Texas' && !condo), `${s} ${kind}`);
    for (const x of feeLines(s, condo).filter(Boolean)) assert.ok(l.includes(x), `${s} ${kind}`);
  }
}
assert.deepEqual(feeLines('Texas', true), []);
assert.deepEqual(feeLines('Ohio'), []);
assert.deepEqual(cameraLines('Texas', false, 'my fence'), []);

const tx = letterText({ state: 'Texas', kind: 'hoa', fines, noticeOnly: true, hearing: 'refused', hoaName: 'Lakeview' });
assert.match(tx, /§202\.023\(b\)/);
assert.match(tx, /§209\.008\(b\)[^\n]+no attorney's fees have been or will be charged/);
// 听证已经开过，条件已经过了；违规已经改好的回信也不写
assert.doesNotMatch(letterText({ state: 'Texas', kind: 'hoa', fines, hearing: 'done' }), /209\.008/);
assert.doesNotMatch(violationResponseLetter({ about: 'my camera', state: 'Texas', stance: 'fixed', today }), /209\.008|202\.023/);
// 收信程序照样读得出罚款
assert.deepEqual(parseDirectFineLetter(letterText({ state: 'Texas', kind: 'hoa', fines, hoaName: 'Lakeview' })), { hoaName: 'Lakeview', fines });

const cr = (/** @type {object} */ v) => changeRequestLetter({ change: 'other', details: 'a small security camera above my front door', today, ...v });
assert.match(cr({ state: 'Texas', denied: 'yes' }), /§202\.023\(b\)[\s\S]+§209\.00505/);
assert.match(cr({ state: 'Utah' }), /§57-8a-218\(22\)\(a\)[^\n]+§57-8-8\.1\(5\)/);
assert.doesNotMatch(cr({ state: 'Ohio' }), /camera law|§/);
assert.doesNotMatch(cr({ state: 'Texas', details: 'a fence' }), /202\.023/);
console.log('security-camera and fee-before-hearing tests passed');
