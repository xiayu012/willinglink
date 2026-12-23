import assert from 'node:assert/strict';
import { boardManagerLetter } from './board-manager.mjs';

const blank = boardManagerLetter({ today: '2026-12-18' });
assert.doesNotMatch(blank, /\[|\.\.|§|breach/);
assert.match(blank, /^To our management company\n\nI am writing on behalf of the Board of Directors about the services/);
assert.match(blank, /by 2026-12-28:/);
const n = boardManagerLetter({ kind: 'notice', company: 'Summit Property Management', problems: 'two snow-plow invoices from January are unpaid and we were charged twice for the pool service in March', hoaName: 'Oak Hollow HOA', name: 'Ana Reyes', role: 'President', today: '2026-12-18' });
assert.match(n, /^To Summit Property Management\n\nI am writing on behalf of the Board of Directors of Oak Hollow HOA/);
assert.match(n, /What has not been done: two snow-plow invoices[^\n]*March\./);
assert.match(n, /a credit for anything billed in error/);
assert.match(n, /\n\nAna Reyes\nPresident\nOak Hollow HOA$/);
const h = boardManagerLetter({ kind: 'handover', endDate: 'January 31, 2027', successor: 'Crest Community Management', problems: 'x', today: '2026-12-18' });
assert.match(h, /end of the management agreement on January 31, 2027\./);
assert.match(h, /turn over the following to Crest Community Management by 2026-12-28/);
assert.match(h, /removal of your signature authority[\s\S]*6\. Keys, fobs, gate codes[\s\S]*final accounting/);
assert.doesNotMatch(h, /What has not been done/);
const f = boardManagerLetter({ kind: 'former', endDate: 'March 3', problems: 'the treasurer wiped the association email', hoaName: 'Pine HOA', name: 'Ana Reyes', today: '2026-12-19' });
assert.match(f, /^To the former directors and officers/);
assert.match(f, /as of March 3/);
assert.match(f, /by 2026-12-29/);
assert.match(f, /give the bank the record of the change in directors/);
assert.doesNotMatch(f, /management agreement|police/);
for (const [when, want] of [['November 12 election', ' as of November 12, and'], ['March 3, 2026', ' as of March 3, 2026, and'], ['the last election', ' (the last election), and']])
  assert.ok(boardManagerLetter({ kind: 'former', company: 'Bill Moss', endDate: when }).includes(`no longer hold office${want}`), when);
assert.match(boardManagerLetter({ kind: 'former', company: 'Bill Moss' }), /^To Bill Moss\n/);
console.log('board-manager tests passed');
{
  const x = boardManagerLetter({ kind: 'nonrenew', company: 'Summit', endDate: 'March 1, 2027', hoaName: 'Oak Hollow', name: 'Ana Reyes' });
  assert.match(x, /will not renew[\s\S]*March 1, 2027[\s\S]*confirm in writing/);
  assert.doesNotMatch(x, /\[|undefined/);
}
// 一位董事自己写给物业：不冒充董事会，不威胁解约（2026-12-23，1psig51）
{
  const a = boardManagerLetter({ kind: 'notice', alone: true, problems: 'The insurance line went up $25,000 after the board agreed the budget', hoaName: 'Pine Condo', name: 'Ana Reyes', today: '2026-12-23' });
  assert.match(a, /I am writing in that role only\. The board has not voted on this[\s\S]*What I am asking about: The insurance line[\s\S]*by 2027-01-02:[\s\S]*broker's written quote[\s\S]*Ana Reyes\nDirector\nPine Condo$/);
  assert.doesNotMatch(a, /on behalf of the Board|ending it|remedies|undefined/);
  const f = boardManagerLetter({ kind: 'considering', alone: true });
  assert.match(f, /writing in that role only[\s\S]*Please send every director[\s\S]*Please reply to all directors/);
  assert.doesNotMatch(f, /behalf|The board/);
  const { managerSecond } = await import('./board-manager.mjs');
  assert.match(managerSecond({ kind: 'considering', alone: true })?.body ?? '', /I am a director of an owners' association and I am collecting proposals[\s\S]*has not decided/);
}

// 2026-12-23 r/HOA 1kgy1yi：内华达新公寓，刚接手的董事会想换掉开发商当初找的公司
{
  const { endingDecided, managerSecond } = await import('./board-manager.mjs');
  const { endNote } = await import('./manager-law.mjs');
  for (const x of ['How do we pick a new management company and switch smoothly?', 'We are thinking of switching. Our manager left.', 'What if the old company will not cooperate with the change?']) assert.equal(endingDecided(x), false, x);
  for (const x of ['The board voted to end the contract', 'We want to terminate our management company', 'How do we stop the contract from renewing?', 'It auto-renews on March 1', '董事会决定不续约']) assert.equal(endingDecided(x), true, x);
  const first = boardManagerLetter({ kind: 'considering', company: 'Summit', hoaName: 'Mesa Condominiums', today: '2026-12-23' });
  assert.match(first, /by January 2, 2027:\n1\. The signed management agreement[\s\S]*7\. /);
  assert.doesNotMatch(first, /switch|new company|replace|terminate|will not renew|\[|§/);
  const ask = managerSecond({ kind: 'considering', homes: '84', hoaName: 'Mesa Condominiums' });
  assert.match(ask?.body ?? '', /We have 84 homes\.[\s\S]*9\. Two associations/);
  assert.equal(ask?.watch, false);
  const end = boardManagerLetter({ kind: 'nonrenew', state: 'Nevada', condo: true, builderSigned: true });
  assert.match(end, /ends on the earliest date the agreement or the law allows/);
  assert.match(end, /Under NRS §116\.3105 the association may end such an agreement without penalty, within two years [^.]*, on at least 90 days' notice/);
  assert.match(end, /§116A\.620\(6\)[^.]*[\s\S]*regardless of any unpaid fees/);
  assert.doesNotMatch(boardManagerLetter({ kind: 'nonrenew', state: 'Nevada' }), /116\.3105/);
  assert.doesNotMatch(boardManagerLetter({ kind: 'nonrenew', state: 'Georgia', condo: true, builderSigned: true }), /§/);
  assert.match(endNote('Georgia', true, true) ?? '', /takes a vote of the owners/);
  assert.equal(endNote('Kansas', false, true), null);
  assert.match(boardManagerLetter({ kind: 'nonrenew', state: 'Virginia' }), /renews automatically, Va\. Code §55\.1-1837/);
  const all = managerSecond({ kind: 'handover', company: 'Summit', successor: 'Crest', payFrom: 'from March 1, pay Crest at crest.example/pay' })?.body ?? '';
  assert.match(all, /To every owner[\s\S]*1\. From March 1, pay Crest[\s\S]*Those payments do not move on their own/);
  assert.match(managerSecond({ kind: 'nonrenew' })?.body ?? '', /Keep paying the way you do now/);
  assert.match(boardManagerLetter({ kind: 'builder', company: 'Desert Homes', problems: 'the reserves were never funded' }), /^To Desert Homes[\s\S]*the reserves were never funded\.[\s\S]*Every bond/);
  assert.match(managerSecond({ kind: 'builder', hoaName: 'Mesa Condominiums' })?.body ?? '', /before any release or reduction/);
  for (const k of ['considering', 'nonrenew', 'handover', 'builder']) for (const y of [boardManagerLetter({ kind: k }), managerSecond({ kind: k })?.body ?? '']) assert.doesNotMatch(y, /\[|undefined|\.\.|FretGone| {2}/, k);
  for (const k of ['notice', 'former', '']) assert.equal(managerSecond({ kind: k }), null);
}

// 2026-12-23 r/HOA 1xg38il：纽约合作公寓，银行说物业才是客户，把表格给了物业
{
  const { managerSecond } = await import('./board-manager.mjs');
  const bank = boardManagerLetter({ kind: 'bank', bank: 'Harbor Bank', company: 'Summit Management', problems: 'The bank gave the signer forms to the manager and told us to work through them', hoaName: 'Elm Street Owners Corp.', name: 'Ana Reyes', role: 'President', today: '2026-12-23' });
  assert.match(bank, /^To Harbor Bank\n[\s\S]*Our management company, Summit Management, is a company the board hired\.[\s\S]*by January 2, 2027:\n1\. For every account[\s\S]*5\. /);
  assert.match(bank, /do not stop regular payments/);
  const mgr = managerSecond({ kind: 'bank', bank: 'Harbor Bank', company: 'Summit Management' })?.body ?? '';
  assert.match(mgr, /^To Summit Management\n[\s\S]*accounts at Harbor Bank\.[\s\S]*Send the board every form/);
  for (const y of [bank, mgr, boardManagerLetter({ kind: 'bank' }), managerSecond({ kind: 'bank' })?.body ?? '']) assert.doesNotMatch(y, /\[|undefined|\.\.|FretGone|§| {2}/);
}
