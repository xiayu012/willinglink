// 自己家里面能不能自己做主（2026-12-23，r/HOA bx3856）
import assert from 'node:assert/strict';
import { INSIDE, insideLines } from './inside-unit.mjs';
import { changeRequestLetter } from './change-request.mjs';
import { boardProposalLetter, proposalJointItems, votersNotice } from './board-proposal.mjs';
import { JURISDICTIONS } from './law-sweeps.mjs';

for (const s of Object.keys(INSIDE)) assert.ok(JURISDICTIONS.includes(s), s);
for (const s of JURISDICTIONS) {
  const [line = ''] = insideLines(s, { notice: true });
  assert.equal(Boolean(line), Boolean(INSIDE[s]), s);
  assert.doesNotMatch(line, /undefined|\.\.|\[| {2}|void|illegal|FretGone|—/, s);
}
assert.match(insideLines('Colorado')[0], /38-33\.3-211\(1\)\(a\).*own unit.*subject to the declaration\. .*name the section of the declaration\./);
assert.match(insideLines('Hawaii')[0], /may not unreasonably withhold/);
assert.match(insideLines('Ohio')[0], /right to paint, tile/);
assert.match(insideLines('Illinois')[0], /unless the condominium instruments say otherwise\. If you believe ours do,/);
assert.match(insideLines('Wisconsin')[0], /nuisance that substantially affects other units\. If you believe this law/);
assert.match(insideLines('Delaware', { notice: true })[0], /This is that notice/);
assert.doesNotMatch(insideLines('Delaware')[0], /This is that notice/);
for (const s of ['New York', 'Kentucky', 'Rhode Island', 'Texas']) assert.deepEqual(insideLines(s), []);

// 换地板的申请：先问要不要批，给隔音数据；独栋小区的审批法条（得州 209 章、佛州 720 章）不进来
const floor = { change: 'interior', details: 'new vinyl plank floor in the living room', sound: 'IIC 60 with the underlay', today: '2026-12-23' };
const co = changeRequestLetter({ ...floor, state: 'Colorado' });
assert.match(co, /approve a change inside my home\.\nWhat I plan to do: new vinyl plank[\s\S]*Sound: IIC 60 with the underlay\. I can send[\s\S]*If this needs no approval, say so in writing[\s\S]*where it is written\.[\s\S]*38-33\.3-211/);
assert.doesNotMatch(changeRequestLetter({ ...floor, state: 'Texas', denied: 'yes' }), /209/);
assert.doesNotMatch(changeRequestLetter({ ...floor, state: 'Florida' }), /720/);
assert.doesNotMatch(changeRequestLetter({ change: 'fence', state: 'Colorado' }), /38-33\.3-211|needs no approval/);

// 业主要投票的草稿
const p = { kind: 'draft', state: 'Colorado', inside: true, vote: 'at the annual meeting, March 15, 2027', clause: '“the color of limited common elements may not be changed without the consent of all the Unit Owners.”', proposal: 'Leave out paint, and set a sound rating for hard floors', why: 'One owner could block any change in every home', wrongDate: 'The bylaws say a weekend in March; it is set for a Monday at 1:30 pm', name: 'Ana', today: '2026-12-23' };
const l = boardProposalLetter(p);
assert.match(l, /owners will vote on \(at the annual meeting, March 15, 2027\)[\s\S]*The part I mean: "the color[^"]*Unit Owners\."[\s\S]*38-33\.3-211[\s\S]*About the meeting: The bylaws say[\s\S]*1\. Put this part to its own vote[\s\S]*5\. Set a date that our documents allow/);
assert.doesNotMatch(l, /lets the board adopt this rule/);
const n = votersNotice(p);
assert.match(n.body, /^To my fellow owners[\s\S]*What worries me: One owner[\s\S]*Vote, even if you live elsewhere[\s\S]*Ana$/);
assert.equal(n.watch, false);
for (const t of [l, n.body, votersNotice({ kind: 'draft', vote: 'in March' }).body, boardProposalLetter({ kind: 'draft', vote: 'in March' })]) assert.doesNotMatch(t, /undefined|null|\.\.|\[|\n\n\n|illegal|FretGone|—/);
assert.equal(votersNotice({ kind: 'draft' }), null);
assert.equal(votersNotice({ kind: 'adopt', vote: 'in March' }), null);
assert.match(boardProposalLetter({ kind: 'draft', proposal: 'x' }), /lets the board adopt this rule/);
assert.match(proposalJointItems(p)[1], /own vote/);
console.log('inside-unit tests passed');
console.log(process.argv[2] ? `${l}\n=====\n${n.body}\n=====\n${co}` : '');
