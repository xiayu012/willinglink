import assert from 'node:assert/strict';
import { unauthorizedWorkLetter } from './unauthorized-work.mjs';

const blank = unauthorizedWorkLetter({ today: '2026-12-17' });
assert.doesNotMatch(blank, /\[/);
assert.doesNotMatch(blank, /\.\./);
assert.doesNotMatch(blank, /§/);
assert.match(blank, /I am writing about work done on my property\. I did not give permission for it\./);
assert.match(blank, /Please send me, by December 24, 2026:/);
assert.match(blank, /3\. The name of the person who instructed the work/);
assert.doesNotMatch(blank, /4\. /);

const full = unauthorizedWorkLetter({ what: 'the fence was cut down', where: 'my back yard', when: 'December 3', who: 'the board president', contractor: 'Acme Tree Service', damage: 'my fence and two shrubs are gone', hoaName: 'Oak HOA', name: 'Ana', home: 'Unit 3', today: '2026-12-17' });
assert.match(full, /I am writing about work done at my back yard on December 3: the fence was cut down\. I did not give permission for it\./);
assert.match(full, /I understand it was arranged by the board president\./);
assert.match(full, /The work was done by Acme Tree Service\./);
assert.match(full, /The result: my fence and two shrubs are gone\./);
assert.match(full, /4\. Who will pay to repair the damage/);
assert.match(full, /\n\nAna\nUnit 3$/);
assert.doesNotMatch(full, /\.\./);
// 公共区域和加州议程外表决（2026-12-22）
{
  const { unauthorizedWorkLetter: w } = await import('./unauthorized-work.mjs');
  const ca = w({ shared: true, state: 'California', unlisted: true, agenda: 'tree trimming', what: 'removal of trees' });
  assert.match(ca, /4930\(a\)[\s\S]*tree trimming[\s\S]*4955/);
  assert.doesNotMatch(ca, /my property|my home|did not give permission/);
  assert.doesNotMatch(w({ shared: true, state: 'Ohio', unlisted: true }), /§/);
  assert.doesNotMatch(w({ shared: true, state: 'California' }), /§/);
}
// 2026-12-23 线上实测：大写开头接进句子中间；和催维修的信不打架
{
  const x = unauthorizedWorkLetter({ what: 'An old tree in our front yard was cut down', where: 'Our front yard' });
  assert.match(x, /work done at our front yard: an old tree in our front yard was cut down\./);
  assert.match(x, /1\. Written confirmation that, apart from repairs I have asked for, no further work/);
  assert.match(unauthorizedWorkLetter({ where: 'Elm Street' }), /at Elm Street\./);
}
// 剪走的是网络公司的线（2026-12-23，1cuqgx4）
{
  const { utilityLineLetter, lineOwner } = await import('./unauthorized-work.mjs');
  assert.equal(lineOwner('The HOA had someone get on our roof and cut our Spectrum internet wire.'), 'Spectrum');
  assert.equal(lineOwner('The cable from the pole was ripped off. AT&T came out.'), 'AT&T');
  assert.equal(lineOwner('They cut down our tree. We have Spectrum.'), '');
  assert.equal(lineOwner('They cut our sprinkler line.'), '');
  const facts = { what: 'The internet wire was cut and taken', where: 'Our roof', when: 'Today', who: 'A man who said he was with the HOA', utility: 'Spectrum', newLine: 'Monday' };
  const board = unauthorizedWorkLetter({ ...facts, damage: 'no internet until the new line is in' });
  assert.match(board, /The person who came was a man who said he was with the HOA\./);
  assert.match(board, /belongs to Spectrum, not to me or the association\. A new one is due to be installed on Monday\. Please tell every board member/);
  assert.match(board, /raise it with Spectrum and with me before then/);
  assert.doesNotMatch(board, /arranged by a man|illegal|crime|§/i);
  assert.doesNotMatch(unauthorizedWorkLetter({ what: 'the fence was cut down' }), /the line/);
  const co = utilityLineLetter(facts);
  assert.match(co, /^To Spectrum\n\nI am a customer, and your line at my home was damaged by someone other than me today, at our roof: the internet wire/);
  assert.match(co, /3\. Write to my homeowners association yourselves/);
  assert.doesNotMatch(co + utilityLineLetter({ utility: 'Cox' }), /undefined|\.\.|FretGone/);
}
// 还没动工、说要收我的钱（jk3p0k）
{
  const { plannedWorkLetter, plannedJointItems } = await import('./unauthorized-work.mjs');
  const l = plannedWorkLetter({ what: 'raising my patio slab by 3 inches', where: 'My patio', charge: '$1,400', sameFor: 'five homes in our row', side: 'the slab is level and has not sunk', today: '2026-12-23' });
  assert.match(l, /has not|have not agreed/);
  assert.match(l, /at my patio/);
  assert.match(l, /December 30, 2026/);
  assert.equal(plannedJointItems('five homes').length, 4);
  assert.equal(plannedJointItems('').length, 0);
  if (process.argv.includes('--print')) console.log(l);
}
console.log('unauthorized-work tests passed');
