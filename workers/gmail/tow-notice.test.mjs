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
for (const s of ['Texas', '']) assert.doesNotMatch(towNoticeLetter({ state: s, amount: '$480', today: '2026-12-16' }), /§|refund/);
console.log('tow-notice tests passed');
