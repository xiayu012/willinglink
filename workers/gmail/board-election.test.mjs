import assert from 'node:assert/strict';
import { boardElectionLetter } from './board-election.mjs';

const blank = boardElectionLetter({ today: '2026-12-17' });
assert.doesNotMatch(blank, /\[/);
assert.doesNotMatch(blank, /\.\./);
assert.doesNotMatch(blank, /§/);
assert.match(blank, /run the election of directors openly and fairly\./);
assert.match(blank, /Please send me, by December 31, 2026:/);
assert.doesNotMatch(blank, /inspect the ballots/);

const ca = boardElectionLetter({ problems: ['notice', 'ballots'], item: 'the write-in candidate', state: 'California', hoaName: 'Oak HOA', name: 'Ana', home: 'Unit 3', today: '2026-12-17' });
assert.match(ca, /: owners were given little or no notice of the election; I have questions about how the ballots or proxies are being handled and counted\./);
assert.match(ca, /§5115/);
assert.match(ca, /§5105\(a\)\(3\)/);
assert.match(ca, /§5125/);
assert.match(ca, /inspect the ballots, proxies, voter list and tally/);
assert.match(ca, /The board's answer on the write-in candidate, in writing\./);
assert.match(ca, /\n\nAna\nUnit 3$/);
assert.doesNotMatch(ca, /\.\./);
assert.doesNotMatch(boardElectionLetter({ state: 'South Dakota', today: '2026-12-17' }), /§/);
const fle = boardElectionLetter({ state: 'Florida', problems: ['notice'], today: '2026-12-18' });
assert.match(fle, /Florida Statutes chapter 720, §720\.306\(9\)\(a\)/);
assert.match(fle, /not less than 14 days before the meeting/);
assert.doesNotMatch(fle, /§5115/);
const txe = boardElectionLetter({ state: 'Texas', problems: ['notice'], today: '2026-12-18' });
assert.match(txe, /Texas Property Code chapter 209, §209\.00593\(a\)/);
assert.match(txe, /not later than the 10th day or earlier than the 60th day/);
assert.match(boardElectionLetter({ state: 'Minnesota', today: '2026-12-18' }), /§515B\.3-108\(a\)[\s\S]*election of successor directors/);
assert.match(boardElectionLetter({ state: 'Ohio', today: '2026-12-18' }), /§5312\.03\(A\)\(1\)/);
assert.match(boardElectionLetter({ state: 'Ohio', today: '2026-12-18' }), /\n\nIf instead this is a condominium[\s\S]*not less than one-fifth to expire annually/);
assert.match(boardElectionLetter({ state: 'Florida', today: '2026-12-18' }), /720\.306[\s\S]*\n\nIf instead this is a condominium[\s\S]*§718\.112\(2\)\(d\)3[\s\S]*secret ballot/);
const rc = boardElectionLetter({ problems: ['recall'], when: 'April 19', state: 'California' });
assert.match(rc, /set for April 19\.[\s\S]*Civil Code §5100\)[\s\S]*1\. Who will run the vote[\s\S]*5\. If directors are removed/);
assert.doesNotMatch(rc, /§5115|\[|6\./);
assert.doesNotMatch(boardElectionLetter({ problems: ['recall'], state: 'Ohio' }), /§/);
assert.match(boardElectionLetter({ problems: ['recall'], when: 'The recall meeting is in two weeks' }), /removing directors\. Owners/);
// 2026-12-23：说了是 HOA 就不印公寓法条，反过来也一样；通知来得晚不写成“几乎没通知”。
const flHoa = boardElectionLetter({ state: 'Florida', kind: 'hoa', problems: ['late'], today: '2026-12-23' });
assert.match(flHoa, /720\.306/);
assert.doesNotMatch(flHoa, /718|condominium|little or no notice/);
assert.match(flHoa, /notice of the election came so late that owners had little real chance/);
const flCondo = boardElectionLetter({ state: 'Florida', kind: 'condo', today: '2026-12-23' });
assert.match(flCondo, /\n\nIf this is a condominium[\s\S]*§718\.112/);
assert.doesNotMatch(flCondo, /720\.306|If instead/);
assert.doesNotMatch(boardElectionLetter({ state: 'Ohio', kind: 'hoa' }), /condominium/);
assert.doesNotMatch(boardElectionLetter({ state: 'Ohio', kind: 'condo' }), /5312/);
assert.match(boardElectionLetter({ state: 'Texas', kind: 'condo' }), /209\.00593/);
assert.doesNotMatch(boardElectionLetter({ problems: ['notice', 'late'] }), /little or no notice/);
// 2026-12-23：选举前拿未整改的违规挡人
{
  const { standingDue } = await import('./board-election.mjs');
  const pa = boardElectionLetter({ problems: ['standing'], when: 'January 20', open: 'a scrape on the garage door; moss behind a bush', done: 'I repainted the door on January 9 and cleaned the siding', item: 'whether each director is an owner of record', state: 'Pennsylvania', kind: 'hoa', name: 'Ana', today: '2027-01-10' });
  assert.match(pa, /directors on January 20\. I have been told that open violations may/);
  assert.match(pa, /What I have done: I repainted[^\n]*siding\. I attach photos/);
  assert.match(pa, /§5302\(a\)\(11\)[^\n]*only for a period during which[^\n]*remain uncured/);
  assert.doesNotMatch(pa, /§3302|\[|\.\.|not given a fair way/);
  assert.match(pa, /Please, by January 17, 2027:/);
  assert.match(pa, /6\. Answer in writing: whether each director/);
  assert.match(pa, /treat it as done for this election/);
  // 没说做完了，就不说有照片
  assert.doesNotMatch(boardElectionLetter({ problems: ['standing'] }), /photos|§|What was listed/);
  const mo = boardElectionLetter({ problems: ['standing'], bar: 'money', done: 'I paid the March dues', state: 'Minnesota' });
  assert.match(mo, /an unpaid balance may keep me/);
  assert.doesNotMatch(mo, /photos|finished work|open violation/);
  assert.match(mo, /§515B\.3-110\(a\) makes void/);
  assert.equal(standingDue('January 20', '2026-12-23'), 'December 30, 2026');
  assert.equal(standingDue('January 5, 2027', '2027-01-04'), '');
  assert.equal(standingDue('sometime', '2027-01-04'), 'January 11, 2027');
}
// 16ppslg：写入候选人的票被作废，规则却允许。
const tossed = boardElectionLetter({ problems: ['ballots', 'tossed'], state: 'California', votes: 'about 170 for the two write-in candidates, 40 for the president', claimed: 'nobody nominated them from the floor', rule: '"Write-in candidates are permitted, provided they meet the required Candidate Qualification."', when: 'October 11', today: '2026-12-23' });
assert.match(tossed, /^To the Board of Directors, the manager and the inspector of elections\n/);
assert.match(tossed, /about 170 for the two write-in candidates, 40 for the president\./);
assert.match(tossed, /Our own rules say: “Write-in candidates are permitted, .*Qualification\.”\n/);
assert.match(tossed, /small claims court/);
assert.match(tossed, /1\. Keep every ballot/);
assert.match(tossed, /have the inspector count them/);
assert.match(tossed, /repeat election is held on October 11:/);
assert.match(tossed, /by December 30, 2026/);
const plain = boardElectionLetter({ problems: ['tossed'], state: 'Ohio', kind: 'hoa', today: '2026-12-23' });
assert.doesNotMatch(plain, /quoted above|Our own rules say|\[|undefined/);
console.log('board-election tests passed');
