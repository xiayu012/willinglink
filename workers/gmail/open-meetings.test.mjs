import assert from 'node:assert/strict';
import { openMeetingsLetter } from './open-meetings.mjs';

const blank = openMeetingsLetter({ today: '2026-12-17' });
assert.doesNotMatch(blank, /\[/);
assert.doesNotMatch(blank, /\.\./);
assert.doesNotMatch(blank, /§/);
assert.match(blank, /^To the Board of Directors and the manager\n\nI am asking the board to hold its meetings, tell owners about them and open them to owners\.\n/, '没有读到法条的州不说规矩要求');
assert.match(blank, /Please send me, by December 31, 2026:/);
assert.match(blank, /1\. The date, time and place of the next board meeting, with its agenda/);
assert.doesNotMatch(blank, /5\. /);

// 2026-12-23 加州公寓帖：网上开会一直被静音，信里要有后果
assert.match(openMeetingsLetter({ problems: ['removed'], state: 'California', today: '2026-12-17' }), /§4955, a member may sue within one year[\s\S]*\$500 for each violation/);
const ca = openMeetingsLetter({ problems: ['none', 'closed', 'outside'], since: 'March 2024', state: 'California', hoaName: 'Oak HOA', name: 'Ana', home: 'Unit 3', today: '2026-12-17' });
assert.match(ca, /: I do not know of any board meeting held recently; owners are not allowed to attend or speak; decisions seem to be made without a meeting\./);
assert.match(ca, /§4920\(a\) and \(d\)/);
assert.match(ca, /§4925/);
assert.match(ca, /§4950\(a\)/);
assert.match(ca, /since March 2024/);
assert.match(ca, /5\. A list of the decisions the board made/);
assert.match(ca, /\n\nAna\nUnit 3$/);
assert.doesNotMatch(ca, /\.\./);
assert.doesNotMatch(openMeetingsLetter({ state: 'South Dakota', problems: ['minutes'], today: '2026-12-17' }), /§/);
const fl = openMeetingsLetter({ state: 'Florida', problems: ['notice'], today: '2026-12-17' });
assert.match(fl, /Florida Statutes chapter 720/);
assert.match(fl, /§720\.303\(2\)\(a\) and \(b\)/);
assert.match(fl, /at least 48 hours/);
assert.match(fl, /10 business days/);
assert.doesNotMatch(fl, /§4920/);
assert.doesNotMatch(fl, /\.\./);
const tx = openMeetingsLetter({ state: 'Texas', problems: ['notice'], today: '2026-12-18' });
assert.match(tx, /Texas Property Code chapter 209, §209\.0051\(c\)/);
assert.match(tx, /144 hours before a regular meeting and 72 hours before a special meeting/);
assert.doesNotMatch(tx, /§4910|720\.303/);
assert.match(openMeetingsLetter({ state: 'North Carolina', today: '2026-12-18' }), /General Statutes Chapter 47F, §47F-3-108\(a\)/);
assert.match(openMeetingsLetter({ state: 'Illinois', today: '2026-12-18' }), /765 ILCS 160\), §1-40\(b\)\(5\)/);
assert.match(openMeetingsLetter({ state: 'Arizona', today: '2026-12-18' }), /Title 33, chapter 16, §33-1804\(A\)/);
assert.match(openMeetingsLetter({ state: 'Virginia', today: '2026-12-18' }), /Va\. Code §55\.1-1816\(A\)/);
assert.match(openMeetingsLetter({ state: 'Minnesota', today: '2026-12-18' }), /chapter 515B, §515B\.3-103\(g\)/);
assert.match(openMeetingsLetter({ state: 'Pennsylvania', today: '2026-12-18' }), /68 Pa\.C\.S\. chapter 53[\s\S]*§5308\(a\)/);
assert.match(openMeetingsLetter({ state: 'Ohio', today: '2026-12-18' }), /chapter 5312, §5312\.04\(C\)[\s\S]*I ask the board to authorize owners to attend/);
assert.match(openMeetingsLetter({ state: 'Nevada', today: '2026-12-18' }), /chapter 116, NRS 116\.31083\(1\)[\s\S]*beginning and the end of each meeting/);
assert.match(openMeetingsLetter({ state: 'Oregon', today: '2026-12-18' }), /ORS chapter 94\), ORS 94\.644\(1\)[\s\S]*at least three days before the meeting/);
assert.match(openMeetingsLetter({ state: 'Maryland', today: '2026-12-18' }), /Title 11B\), §11B-111\(1\)[\s\S]*closed session only for the purposes listed/);
assert.match(openMeetingsLetter({ state: 'Utah', today: '2026-12-18' }), /Chapter 8a\), §57-8a-226\(1\)[\s\S]*request for email notice of every board meeting/);
assert.match(openMeetingsLetter({ state: 'Connecticut', today: '2026-12-18' }), /chapter 828\) apply to this community, §47-250\(b\)\(1\)[\s\S]*at least five days before the meeting/);
assert.match(openMeetingsLetter({ state: 'Florida', today: '2026-12-18' }), /chapter 720[\s\S]*\n\nIf instead this is a condominium governed by Florida Statutes chapter 718, §718\.112\(2\)\(c\)[\s\S]*48 continuous hours/);
assert.match(openMeetingsLetter({ state: 'Illinois', today: '2026-12-18' }), /765 ILCS 160[\s\S]*\n\nIf instead this is a condominium governed by the Illinois Condominium Property Act \(765 ILCS 605\), §18\(a\)\(9\)\(A\)/);
assert.match(openMeetingsLetter({ state: 'Virginia', today: '2026-12-18' }), /§55\.1-1816\(A\)[\s\S]*\n\nIf instead this is a condominium governed by the Virginia Condominium Act[\s\S]*§55\.1-1949\(B\)\(1\)/);
assert.match(openMeetingsLetter({ state: 'Arizona', today: '2026-12-18' }), /33-1804\(A\)[\s\S]*\n\nIf instead this is a condominium governed by Arizona Revised Statutes Title 33, chapter 9, §33-1248\(A\)/);
assert.match(openMeetingsLetter({ state: 'Pennsylvania', today: '2026-12-18' }), /\n\nIf instead this is a condominium governed by 68 Pa\.C\.S\. chapter 33[\s\S]*§3308\(a\)/);
assert.match(openMeetingsLetter({ state: 'Ohio', today: '2026-12-18' }), /\n\nIf instead this is a condominium governed by Ohio Revised Code chapter 5311, §5311\.08\(A\)\(3\)/);
assert.match(openMeetingsLetter({ state: 'Texas', today: '2026-12-18' }), /209\.0051[\s\S]*\n\nIf instead this is a condominium governed by the Texas Uniform Condominium Act[\s\S]*§82\.108\(f\)[\s\S]*treat this letter as that written request/);
assert.match(openMeetingsLetter({ state: 'North Carolina', today: '2026-12-18' }), /47F-3-108[\s\S]*\n\nIf instead this is a condominium governed by North Carolina General Statutes Chapter 47C, §47C-3-108\(a\)/);
assert.match(openMeetingsLetter({ state: 'Maryland', today: '2026-12-18' }), /11B-111[\s\S]*\n\nIf instead this is a condominium governed by the Maryland Condominium Act[\s\S]*§11-109\(d\)\(6\)/);
assert.match(openMeetingsLetter({ state: 'Oregon', today: '2026-12-18' }), /ORS 94\.644[\s\S]*\n\nIf instead this is a condominium governed by the Oregon Condominium Act \(ORS chapter 100\), ORS 100\.420\(1\)/);
{
  const { openMeetingsLetter } = await import('./open-meetings.mjs');
  assert.match(openMeetingsLetter({ problems: ['closed'] }), /collecting signatures to call a special meeting/);
}
for (const [state, cite] of [['Florida', /720\.303\(2\)\(a\) the same rules apply to a committee/], ['Arizona', /33-1804\(A\)/], ['Virginia', /55\.1-1816/], ['Washington', /64\.90\.445/]]) {
  const x = openMeetingsLetter({ problems: ['committee'], state });
  assert.match(x, cite);
  assert.match(x, /architectural or other committee/);
}
{
  const x = openMeetingsLetter({ problems: ['nominutes'], since: 'February 2026' });
  assert.match(x, /a meeting was held \(February 2026\) and I understand no minutes were taken/);
  assert.match(x, /ballots or vote count, any recording and any presentation/);
  assert.doesNotMatch(x, /minutes of the board meetings held in the last 12 months/);
}
console.log('open-meetings tests passed');
{
  const { openMeetingsLetter: w } = await import('./open-meetings.mjs');
  const x = w({ problems: ['removed'], when: 'on May 3', state: 'California' });
  assert.match(x, /meeting on May 3[\s\S]*§4925[\s\S]*1\. The reason I was removed/);
}
// 1dcktqp（纽约公寓）：一年一次静音网会，董事会怕吵起来。给一套能试一次的开法；长的经过单独成句。
{
  const { openMeetingsLetter: w, openMeetingsJointItems } = await import('./open-meetings.mjs');
  const x = w({ problems: ['closed', 'muted'], state: 'New York', since: 'the board cut meetings to one Zoom meeting a year with all owners muted', reason: "they don't want it to turn into chaos from agitators", today: '2026-12-23' });
  assert.doesNotMatch(x, /§|as the rules require|\[|\.\./);
  assert.match(x, /\nThe board cut meetings to one Zoom meeting a year with all owners muted\.\n/);
  assert.doesNotMatch(x, /going on since/);
  assert.match(x, /questions sent in ahead will be read out[\s\S]*reason given for keeping meetings closed is this: they don't want[\s\S]*two minutes for each owner[\s\S]*try it at the next meeting/);
  assert.doesNotMatch(w({ problems: ['minutes'] }), /I propose this format/);
  assert.match(w({ problems: ['notice'], state: 'California' }), /open them to owners, as the rules require:/);
  assert.equal(openMeetingsJointItems(['muted']).length, 4);
  assert.equal(openMeetingsJointItems().length, 3);
  assert.match(w({ problems: ['closed'], state: 'California' }), /It does not replace what the law above requires/);
  assert.doesNotMatch(w({ problems: ['closed'], state: 'California' }), /try it at the next meeting/, '有法的州不拿权利去换试一次');
}
// s4nbwy：老小区二十来年没有年会和选举，却在罚款、登记留置；只在董事家里开会。
{
  const { openMeetingsLetter: w, openMeetingsJointItems, meetingProblemsSaid } = await import('./open-meetings.mjs');
  assert.deepEqual(meetingProblemsSaid('The board sends no notice and only invites one or two owners.'), ['notice']);
  assert.match(w({ problems: ['notice'], state: 'North Carolina' }), /sent to every owner at the same time/);
  const said = 'there has never been an annual meeting or an election that I know of. The CC&Rs say nothing about fines or any penalty. I called the president and asked to come to the next board meeting and she said no, because they meet at homes';
  assert.deepEqual(meetingProblemsSaid(said), ['annual', 'penalties', 'closed']);
  assert.deepEqual(meetingProblemsSaid('The annual meeting is next week and I was fined $50. The bylaws allow fines.'), []);
  const x = w({ problems: ['annual', 'penalties', 'closed'], reason: 'they meet at board members\' homes and it would not be fair to have visitors', bylaws: 'the bylaws require an annual meeting every year with notice by mail', help: true, today: '2026-12-23' });
  assert.match(x, /1\. The date of the next annual owners' meeting[\s\S]*when and how each was last elected[\s\S]*add no new fines and record no new liens/);
  assert.match(x, /What our governing documents say: the bylaws require an annual meeting/);
  assert.match(x, /somewhere other than a director's home/);
  assert.match(x, /I am willing to help set this one up/);
  assert.doesNotMatch(x, /§|\[|\.\.|illegal|invalid/);
  assert.doesNotMatch(w({ problems: ['closed'], today: '2026-12-23' }), /annual|liens|willing to help/);
  assert.equal(openMeetingsJointItems(['annual', 'penalties']).length, 6);
  const { ownersMeetingNote } = await import('./open-meetings.mjs');
  const all = ownersMeetingNote({ problems: ['annual', 'penalties'], bylaws: 'an annual meeting every year with notice by mail' }) ?? '';
  assert.match(all, /^To every owner in our community[\s\S]*not about blaming[\s\S]*\n4\. Whether you have received a letter about a fine/);
  assert.doesNotMatch(all, /FretGone|\[|\.\.|§/);
  assert.equal(ownersMeetingNote({ problems: ['closed'] }), null);
}

{
  // 2026-12-23，12ektno：选举办过、没人公布结果，不能写成“没有选举”。
  const { openMeetingsLetter: w, meetingProblemsSaid: said } = await import('./open-meetings.mjs');
  assert.deepEqual(said('The board has changed and they never informed the community who won the election'), ['results']);
  assert.deepEqual(said('They told us who won the election.'), []);
  const l = w({ problems: ['results', 'none'], today: '2026-12-23' });
  assert.match(l, /To the manager: [^\n]*forward this letter to each of them[\s\S]*1\. The result of the last election[\s\S]*2\. The name, role and end of term/);
  assert.doesNotMatch(l, /any recent annual|\[|\.\.|§/);
  assert.equal((w({ problems: ['results', 'annual'], today: '2026-12-23' }).match(/current director/g) ?? []).length, 1);
}
