import assert from 'node:assert/strict';
import { towNoticeLetter } from './tow-notice.mjs';

const blank = towNoticeLetter({ today: '2026-12-16' });
assert.doesNotMatch(blank, /\[/);
assert.doesNotMatch(blank, /\.\./);
assert.match(blank, /^To the Board of Directors and the manager\n\nMy vehicle was towed\.\n/);
assert.match(blank, /Please send me, by 2026-12-23:/);
assert.doesNotMatch(blank, /§|I did not see|I did not receive/);

const ca = towNoticeLetter({ state: 'California', when: 'December 10', where: 'the visitor lot', company: 'Fast Tow', amount: '$480', noSign: true, noNotice: true, hoaName: 'Oak HOA', name: 'Ana', home: 'Unit 3', today: '2026-12-16' });
assert.match(ca, /My vehicle was towed on December 10 from the visitor lot by Fast Tow\. I paid \$480 to get it back\./);
assert.match(ca, /I did not see a sign at the entrance that warned of towing\./);
assert.match(ca, /I did not receive a notice of a parking violation before the tow\./);
assert.match(ca, /§22658\(a\)/);
assert.match(ca, /§22658\(f\)/);
assert.match(ca, /§22658\(e\)\(1\)/);
assert.match(ca, /4\. When the association notified the local traffic law enforcement agency\./);
assert.match(ca, /I ask it to refund \$480/);
assert.match(ca, /\n\nAna\nUnit 3$/);
assert.doesNotMatch(ca, /\.\./);
const fl = towNoticeLetter({ state: 'Florida', amount: '$300', today: '2026-12-16' });
assert.match(fl, /§715\.07\(2\)\(a\)/);
assert.match(fl, /within 30 minutes/);
assert.match(fl, /4\. Where the vehicle was stored/);
assert.doesNotMatch(fl, /22658|refund/);
const tx = towNoticeLetter({ state: 'Texas', amount: '$300', today: '2026-12-16' });
assert.match(tx, /If Texas Occupations Code chapter 2308 applies/);
assert.match(tx, /§2308\.252\(a\)/);
assert.match(tx, /§2308\.255\(a\)/);
assert.match(tx, /4\. The written verification/);
assert.doesNotMatch(tx, /22658|715\.07|refund/);
for (const s of ['']) assert.doesNotMatch(towNoticeLetter({ state: s, amount: '$480', today: '2026-12-16' }), /§|refund/);
{
  const { towNoticeLetter } = await import('./tow-notice.mjs');
  assert.match(towNoticeLetter({ company: 'Ace Towing' }), /To Ace Towing: a copy of this letter goes to you/);
  assert.doesNotMatch(towNoticeLetter({}), /goes to you/);
}
{
  const { towReport, towCardDispute, towCourt } = await import('./tow-notice.mjs');
  const a = { state: 'California', noAuth: true, nobodyThere: true, company: 'Ace', amount: '$480', when: 'December 1' };
  assert.match(towReport(a), /report number/);
  assert.match(towReport(a), /§22658\(l\)\(1\)\(A\)/);
  assert.match(towCardDispute(a), /dispute the charge of \$480 from Ace/);
  assert.match(towCourt({ state: 'Texas', noSign: true, company: 'Ace', hoaName: 'Oak HOA' }), /§2308\.452[\s\S]*No sign restricting parking[\s\S]*§2308\.404/);
  for (const f of [towReport, towCardDispute, towCourt]) assert.doesNotMatch(f({ state: 'Ohio' }), /§|\[|undefined/);
}
assert.match(towNoticeLetter({ state: 'California' }), /four times the towing/);
assert.match(towNoticeLetter({ state: 'Ohio' }), /small claims court to recover/);
console.log('tow-notice tests passed');
