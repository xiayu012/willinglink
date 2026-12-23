import assert from 'node:assert/strict';
import { boardDuesNoticeLetter } from './board-dues-notice.mjs';

const blank = boardDuesNoticeLetter({ today: '2026-12-17' });
assert.doesNotMatch(blank, /\[/);
assert.doesNotMatch(blank, /\.\./);
assert.doesNotMatch(blank, /§|lien|attorney|lawyer|foreclos|lawsuit/i);
assert.match(blank, /^Dear owner,/);
assert.match(blank, /Our records show unpaid assessments\./);
assert.match(blank, /Please pay by December 31, 2026, or write to us by then/);

const full = boardDuesNoticeLetter({ owner: 'Mr. Lee', unit: 'Unit 5', amount: '1800', period: 'the last twelve months', howToPay: 'by check to the HOA office or through the portal', hoaName: 'Oak HOA', name: 'Ana Ruiz', role: 'Treasurer', contact: 'treasurer@oak.org', today: '2026-12-17' });
assert.match(full, /^Dear Mr\. Lee,/);
assert.match(full, /from the board of Oak HOA\. Our records show \$1,800 in unpaid assessments for the last twelve months\./);
assert.match(full, /Please pay by December 31, 2026: by check to the HOA office or through the portal, or write to us/);
assert.match(full, /You can reach us at treasurer@oak\.org\./);
assert.match(full, /\n\nAna Ruiz, Treasurer$/);
assert.doesNotMatch(full, /\.\./);
assert.match(boardDuesNoticeLetter({ unit: 'Unit 5', today: '2026-12-17' }), /^To the owner of Unit 5,/);
assert.match(boardDuesNoticeLetter({ owner: 'the Changs', amount: '$180 each', period: 'October and November', today: '2026-12-21' }), /^To the Changs,[\s\S]*unpaid assessments for October and November: \$180 each\./);

// 第二封：提醒过了没人理（2026-12-23，14shrmz）
const { secondDuesNotice, lenderNotice, reminderIgnored } = await import('./board-dues-notice.mjs');
const { DUES_RULES, duesNotes, duesRule } = await import('./dues-notice-rules.mjs');
const { JURISDICTIONS } = await import('./law-sweeps.mjs');
const ma = { state: 'Massachusetts', kind: 'condo', late60: true, owner: 'Carla Poe', unit: 'Unit 2', amount: '6806.48', made: 'Her share of the roof replacement\nTwo months of common expenses', approved: 'by written consent of two of three owners', plan: 'twelve monthly payments', contact: 'trustees@oak.org', name: 'Lee Roe', role: 'Trustee', today: '2026-12-23' };
const m2 = secondDuesNotice(ma);
assert.match(m2, /^Sent by certified mail and first-class mail\n[\s\S]*\$6,806\.48 unpaid:\n- Her share[\s\S]*by January 22, 2027:\n1\. Pay[\s\S]*We offer this one: twelve monthly payments[\s\S]*at least sixty days\.\nThis notice is given under M\.G\.L\. c\. 183A, §6\(c\)\./);
assert.match(lenderNotice(ma), /first mortgage[\s\S]*The amount unpaid is \$6,806\.48:/);
// 没满 60 天：不写那句、不引那条、不通知贷款方
assert.doesNotMatch(secondDuesNotice({ ...ma, late60: false }), /sixty|183A/);
assert.equal(lenderNotice({ ...ma, late60: false }), '');
// 独栋小区不套公寓法；别的州不主动告诉贷款方
assert.doesNotMatch(secondDuesNotice({ ...ma, kind: 'hoa' }), /183A|Sent by/);
assert.equal(lenderNotice({ ...ma, state: 'Texas', kind: 'hoa' }), '');
assert.match(secondDuesNotice({ ...ma, state: 'Texas', kind: 'hoa' }), /by February 6, 2027:[\s\S]*until February 6, 2027 to cure/);
assert.match(secondDuesNotice({ ...ma, state: 'Arizona', kind: 'hoa' }), /YOUR ACCOUNT IS DELINQUENT\. IF YOU DO NOT[\s\S]*§33-1807\(L\)/);
assert.match(duesNotes('California', 'hoa')[0], /separate notice in its own form/);
assert.deepEqual(duesNotes('Ohio', 'hoa'), []);
for (const s of Object.keys(DUES_RULES)) assert.ok(JURISDICTIONS.includes(s), s);
for (const s of ['', ...JURISDICTIONS]) for (const kind of ['hoa', 'condo']) for (const p of [{}, ma]) {
  const l = secondDuesNotice({ ...p, state: s, kind, today: '2026-12-23' });
  assert.doesNotMatch(l + lenderNotice({ ...p, state: s, kind, today: '2026-12-23' }) + duesNotes(s, kind).join(' '), /undefined|null|\[|\.\.| {2}|\n\n\n|FretGone|—|\d{4}-\d\d-\d\d/, `${s} ${kind}`);
  assert.equal(/§|R\.S\. 9/.test(l), Boolean(duesRule(s, kind)?.says('x').length && (p.late60 || !duesRule(s, kind).lender)), `${s} ${kind}`);
}
assert.equal(reminderIgnored("We offered installments and she doesn't answer anything"), true);
assert.equal(reminderIgnored("We've made it clear that we're willing to break it up into smaller payments, but she hasn't responded to any communications"), true);
assert.equal(reminderIgnored('An owner is two months behind. How do I ask nicely?'), false);
console.log('board-dues-notice tests passed');
