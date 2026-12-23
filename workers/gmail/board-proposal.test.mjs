import assert from 'node:assert/strict';
import { boardProposalLetter, proposalJointItems, votersNotice } from './board-proposal.mjs';

const blank = boardProposalLetter({ today: '2026-12-18' });
assert.doesNotMatch(blank, /\[|\.\.|§/);
assert.match(blank, /^To the Board of Directors\n\nI am asking the board to consider a proposal\./);
assert.match(blank, /2\. Take a vote on it, recorded in the minutes\./);
assert.match(blank, /confirm by January 1, 2027 that it is on the agenda/);
assert.doesNotMatch(blank, /The proposal:|Why:|Who supports/);

const full = boardProposalLetter({ kind: 'adopt', proposal: 'Trash cans may be at the curb from 6 pm the evening before pickup until 8 pm on pickup day', why: 'owners are fined for different things because no time is written down', support: '14 owners on Elm Street', speak: true, hoaName: 'Oak HOA', name: 'Ana', home: '12 Elm St', today: '2026-12-18' });
assert.match(full, /^To the Board of Directors, Oak HOA\n\nI am asking the board to consider adopting a rule or policy\./);
assert.match(full, /The proposal: Trash cans may be at the curb[^\n]*pickup day\.\nWhy: owners are fined[^\n]*written down\.\nWho supports it: 14 owners on Elm Street\./);
assert.match(full, /2\. Let me speak for it at that meeting, and take a vote on it/);
assert.match(full, /\n\nAna\n12 Elm St$/);
assert.match(boardProposalLetter({ kind: 'drop', director: true }), /\n\nAs a member of the board, I am asking the board to consider dropping a rule or plan\./);
// 业主表决、日期还没定
{
  const a = { kind: 'draft', ownersVote: true, proposal: 'no fine for a first violation', why: 'a $500 fine is five times the yearly dues', today: '2026-12-23' };
  const l = boardProposalLetter(a);
  assert.match(l, /change to our documents that owners will vote on\. Please change it before the vote\./);
  assert.match(l, /1\. Put this part to its own vote[\s\S]*5\. Tell every owner the date of the vote, and what happens/);
  assert.doesNotMatch(l, /lets the board adopt this rule itself|\(\)/);
  assert.match(votersNotice(a)?.body ?? '', /vote on a change to our documents\.\n/);
  assert.equal(proposalJointItems(a).length, 3);
  assert.equal(votersNotice({ ...a, ownersVote: false }), null);
}
// 建筑委员会成员请董事会把标准写下来（1wit8d3）
{
  const { boardProposalLetter: b } = await import('./board-proposal.mjs');
  const x = b({ kind: 'adopt', committee: true, proposal: 'Say where a second gate may go when a neighbor faces that side' });
  if (!/As a member of the architectural committee, I am asking[\s\S]*not asking to change any approval[\s\S]*members disagree/.test(x)) throw new Error(x);
  if (/committee/.test(b({ kind: 'adopt', proposal: 'x' }))) throw new Error('committee');
}
console.log('board-proposal tests passed');
{
  const v = boardProposalLetter({ kind: 'volunteer', proposal: 'weed and replant the bed at the entrance', offer: 'a Saturday of work and $400', today: '2026-12-19' });
  assert.match(v, /What we offer to put in: a Saturday of work and \$400\./);
  assert.match(v, /We will not start without written approval\.[\s\S]*call 811/);
  assert.doesNotMatch(full, /call 811/);
}
{
  const d = boardProposalLetter({ kind: 'draft', proposal: 'say when decorations may go up; say how an exception is asked for and decided', why: 'the draft only says when they come down', speak: true, name: 'Ana', today: '2026-12-23' });
  assert.match(d, /What I ask to change: say when/);
  assert.match(d, /open meeting where the board will take up the draft, and let me speak before the vote\./);
  assert.match(d, /Tell me which provision[^\n]*If there is none, please put it to a vote of the owners\./);
  assert.match(d, /before any vote on the draft\.\n\nAna$/);
  // 不替董事会提它自己的草稿，也不请它表决通过
  assert.doesNotMatch(d, /consider adopting|Put this proposal|Take a vote|\[|§/);
  assert.match(boardProposalLetter({ kind: 'draft', director: true }), /As a member of the board, I am writing about the draft/);
}
// 邻居一起签（2026-12-23）：只有请求；“我要……”的提案和董事本人不给联署
{
  const { proposalJointItems } = await import('./board-proposal.mjs');
  const items = proposalJointItems({ proposal: 'That the board not renew the management contract in January.' });
  assert.equal(items.length, 3);
  assert.match(items[0], /in the minutes: That the board not renew the management contract in January$/);
  assert.deepEqual(proposalJointItems({ proposal: 'I want my fence approved' }), []);
  assert.deepEqual(proposalJointItems({ proposal: 'Plant trees', director: true }), []);
  assert.deepEqual(proposalJointItems({}), []);
  assert.match(proposalJointItems({ kind: 'draft', proposal: 'say when decorations may go up' })[0], /^Change the draft rule before any vote: say when/);
}

// 2026-12-23 线上实测：填进来的话尾巴带分号、句号打了两个。
{
  const t = boardProposalLetter({ kind: 'adopt', proposal: 'Offer 3 to 5 palettes', support: 'Volunteer members of the committee;', offer: 'We draft the palettes.. Owners choose one', today: '2026-12-23' });
  assert.match(t, /Who supports it: Volunteer members of the committee\.\nWhat we offer to put in: We draft the palettes\. Owners choose one\./);
}

// 大修之前先告诉全体业主（2026-12-23，r/HOA 1qnk9l1）：董事写给同事一封，附上可以直接发的告知信
{
  const { ownersNotice } = await import('./board-proposal.mjs');
  const p = { kind: 'inform', proposal: 'Hold a full owners meeting before the vote', work: 'a new roof and repairs to the outside walls', why: 'several homes have leaks from the roof', assessment: true, director: true, hoaName: 'Oak Court', name: 'Ana', today: '2026-12-23' };
  const l = boardProposalLetter(p);
  assert.match(l, /^To the directors, Oak Court[\s\S]*The work: a new roof and repairs to the outside walls\.[\s\S]*Nothing is voted on there\.[\s\S]*January 6, 2027/);
  assert.doesNotMatch(l, /give the reason|Hold a full owners meeting/);
  const n = ownersNotice(p);
  assert.equal(n.watch, false);
  assert.match(n.body, /major work this year: a new roof and repairs to the outside walls\.[\s\S]*several homes have leaks[\s\S]*No amount is set[\s\S]*If you are selling your home[\s\S]*For the board$/);
  // 不说谁失职，不替董事会报价
  for (const t of [l, n.body, boardProposalLetter({ kind: 'inform' }), ownersNotice({ kind: 'inform' }).body]) assert.doesNotMatch(t, /neglect|fault|\$|undefined|null|\[|\.\.|FretGone|—/);
  assert.doesNotMatch(ownersNotice({ ...p, assessment: false }).body, /special assessment/);
  assert.equal(ownersNotice({ kind: 'adopt' }), null);
  // 董事提别的议案：不再要求同事“书面告诉我理由”
  assert.match(boardProposalLetter({ kind: 'decide', director: true, proposal: 'Hire an engineer' }), /3\. If you would change something in it, tell me before the meeting/);
  assert.match(boardProposalLetter({ kind: 'decide', proposal: 'Hire an engineer' }), /3\. Tell me the result in writing/);
}

// 会长一个人交违规单，另两位董事不同意（2026-12-23，r/HOA 1xgbvrs）：先定一把尺子，再告诉每一户
{
  const { ownersNotice, proposalJointItems } = await import('./board-proposal.mjs');
  const p = { kind: 'standard', rules: 'mowing, edging, weeds in beds and dead plants', why: 'Enforcement was light before the builder left', director: true, hoaName: 'Cedar Run', name: 'Ana', today: '2026-12-23' };
  const l = boardProposalLetter(p);
  assert.match(l, /^To the directors, Cedar Run[\s\S]*1\. What we check: mowing, edging, weeds in beds and dead plants\. [\s\S]*every home including ours[\s\S]*5\. Reports of this kind already sent in wait[\s\S]*January 6, 2027[\s\S]*Ana$/);
  const n = ownersNotice({ ...p, start: 'on February 1' });
  assert.match(n.body, /^To every home in Cedar Run[\s\S]*first check is on February 1\.[\s\S]*14 days[\s\S]*For the board$/);
  assert.equal(n.watch, false);
  assert.deepEqual(proposalJointItems({ kind: 'standard', proposal: 'Check every home' }), []);
  for (const t of [l, n.body, boardProposalLetter({ kind: 'standard' }), ownersNotice({ kind: 'standard' }).body]) assert.doesNotMatch(t, /undefined|null|\[|\.\.|FretGone|—|§| {2}/);
}
