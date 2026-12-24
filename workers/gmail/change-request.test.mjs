import assert from 'node:assert/strict';
import { CHANGES, changeRequestJointItems, changeRequestLetter, changeSaid, cityWantsLetter, developerDecides } from './change-request.mjs';

const blank = changeRequestLetter({ today: '2026-12-16' });
assert.doesNotMatch(blank, /\[/);
assert.doesNotMatch(blank, /\.\./);
assert.match(blank, /^To the Board of Directors and the manager\n\nI am asking the board to approve a change to my home\./);
assert.match(blank, /1\. Tell me in writing, by December 30, 2026, whether the board approves\./);
assert.match(blank, /3\. If you disapprove, give me the reasons in writing/);
assert.doesNotMatch(blank, /Fair Housing|Civil Code|disability/);

const full = changeRequestLetter({ change: 'ac', details: 'a ductless mini-split on the back wall', disability: true, interim: 'keep my window unit in my bedroom', state: 'California', hoaName: 'Sea View HOA', name: 'Ana', home: 'Unit 3B', today: '2026-12-16' });
assert.match(full, /approve an air conditioner at Unit 3B\./);
assert.match(full, /What I plan to do: a ductless mini-split on the back wall\./);
assert.match(full, /42 U\.S\.C\. §3604\(f\)\(3\)/);
assert.match(full, /4\. Until you decide, tell me whether I may keep my window unit in my bedroom\./);
assert.match(full, /§4765/);
assert.match(full, /§4760\(a\)\(2\)/);
assert.match(full, /\n\nAna\nUnit 3B$/);

const noCaDisability = changeRequestLetter({ change: 'ac', disability: false, state: 'California', today: '2026-12-16' });
assert.match(noCaDisability, /§4765/);
assert.doesNotMatch(noCaDisability, /§4760|Fair Housing/);
assert.doesNotMatch(changeRequestLetter({ change: 'solar', disability: true, state: 'Texas', today: '2026-12-16' }), /Civil Code/);
for (const k of Object.keys(CHANGES)) assert.doesNotMatch(changeRequestLetter({ change: k, today: '2026-12-16' }), /\.\./);
// 围栏、外观、助理动物
assert.match(changeRequestLetter({ change: 'fence', today: '2026-12-16' }), /approve a fence\./);
assert.match(changeRequestLetter({ change: 'exterior', today: '2026-12-16' }), /approve an exterior change \(paint, windows, doors or landscaping\)\./);
const an = changeRequestLetter({ change: 'animal', state: 'California', today: '2026-12-16' });
assert.match(an, /approve an exception to the pet rules for an assistance animal\./);
assert.match(an, /3604\(f\)\(3\)/); // 助理动物自动带上合理便利
assert.match(an, /§4760\(a\)\(2\)/);
// 已经提交过/已经书面批准过
const ap = changeRequestLetter({ change: 'exterior', details: 'paint the door green', applied: 'October 2', approval: 'October 20', interim: 'leave the paint as it is', today: '2026-12-16' });
assert.match(ap, /I applied on October 2\./);
assert.match(ap, /The association approved this in writing on October 20\./);
assert.match(ap, /1\. Tell me in writing, by December 30, 2026, whether the board confirms its approval\./);
assert.match(ap, /confirm its approval of an exterior change/);
assert.match(ap, /2\. Until you decide, tell me whether I may leave the paint as it is\./);
assert.match(ap, /3\. If the board believes the approval has expired or can be withdrawn/);
assert.doesNotMatch(ap, /how many days|If you disapprove|the procedure/);
assert.doesNotMatch(ap, /\.\./);
const sol = changeRequestLetter({ change: 'solar', state: 'California', today: '2026-12-16' });
assert.match(sol, /§714\(a\) and \(b\)/);
assert.match(sol, /more than \$1,000/);
assert.doesNotMatch(changeRequestLetter({ change: 'solar', state: 'Texas', today: '2026-12-16' }), /§714/);
assert.doesNotMatch(changeRequestLetter({ change: 'fence', state: 'California', today: '2026-12-16' }), /§714/);
assert.doesNotMatch(sol, /\.\./);
const stx = changeRequestLetter({ change: 'solar', state: 'Texas', today: '2026-12-16' });
assert.match(stx, /Texas Property Code §202\.010\(b\)/);
assert.match(stx, /§202\.010\(e\)/);
const sfl = changeRequestLetter({ change: 'solar', state: 'Florida', today: '2026-12-16' });
assert.match(sfl, /Fla\. Stat\. §163\.04\(2\)/);
assert.match(sfl, /45 degrees/);
assert.doesNotMatch(changeRequestLetter({ change: 'fence', state: 'Texas', today: '2026-12-16' }), /202\.010/);
assert.doesNotMatch(changeRequestLetter({ change: 'solar', state: 'Ohio', today: '2026-12-16' }), /§1(63|4)|202\.010|714/);
assert.doesNotMatch(stx + sfl, /\.\./);
const flc = changeRequestLetter({ change: 'fence', state: 'Florida', today: '2026-12-18' });
assert.match(flc, /Florida Statutes chapter 720, §720\.3035\(1\)\(a\)/);
assert.match(flc, /stating with specificity the rule or covenant it relied on/);
assert.doesNotMatch(changeRequestLetter({ change: 'animal', state: 'Florida', today: '2026-12-18' }), /720\.3035/);
const txc = changeRequestLetter({ change: 'fence', state: 'Texas', today: '2026-12-18' });
assert.match(txc, /Texas Property Code chapter 209[\s\S]*§209\.00505\(d\)/);
assert.match(txc, /not later than the 30th day after it receives the owner's request/);
const den = changeRequestLetter({ change: 'fence', denied: 'November 20', today: '2026-12-18' });
assert.match(den, /I am asking the board to reconsider its denial of my request for a fence\.\nThe request was denied on November 20\./);
assert.match(den, /1\. Tell me the exact rule or guideline the denial relied on/);
assert.match(den, /3\. Put my request for reconsideration on the agenda/);
assert.match(den, /4\. Tell me in writing, by [A-Z][a-z]+ \d+, \d{4}, whether the board now approves, with the reasons if it does not\./);
assert.doesNotMatch(den, /If you disapprove/);
const sil = changeRequestLetter({ change: 'fence', applied: 'October 2', silent: true, today: '2026-12-18' });
assert.match(sil, /I applied on October 2\.\nI have not received a decision\./);
assert.match(sil, /treat a request as approved when no decision is made within the time they allow/);
assert.doesNotMatch(changeRequestLetter({ change: 'fence', today: '2026-12-18' }), /reconsider its denial|not received a decision|treat a request as approved/);
{
  const { changeRequestLetter } = await import('./change-request.mjs');
  assert.match(changeRequestLetter({ state: 'Texas', change: 'fence', denied: 'December 1' }), /I request that hearing now/);
  assert.doesNotMatch(changeRequestLetter({ state: 'Texas', change: 'fence' }), /hearing now/);
  // 开发期不适用 §209.00505（1nb4qsj）
  assert.doesNotMatch(changeRequestLetter({ state: 'Texas', change: 'fence', denied: 'December 1', developer: true }), /I request that hearing now/);
  assert.doesNotMatch(changeRequestLetter({ state: 'Texas', change: 'fence', denied: 'December 1', noBoard: true }), /I request that hearing now/);
}
console.log('change-request tests passed');

assert.match(changeRequestLetter({ change: 'ac', disability: true, state: 'Ohio', today: '2026-12-19' }), /within one year \(42 U\.S\.C\. §3610\)/);
assert.match(changeRequestLetter({ change: 'animal', state: 'Ohio', today: '2026-12-19' }), /§3617/);
assert.doesNotMatch(changeRequestLetter({ change: 'fence', state: 'Ohio', today: '2026-12-19' }), /§3610/);

// 坏了等审批：三天内答复、一次说清缺什么、先准临时保护；不说自己先动工
{
  const { changeRequestLetter: w } = await import('./change-request.mjs');
  const u = w({ change: 'roof', urgent: 'the roof leaks into a bedroom', silent: true, today: '2026-12-19' });
  assert.match(u, /by December 22, 2026/);
  assert.match(u, /list all of it in one reply/);
  assert.match(u, /temporary work that stops the damage/);
  assert.doesNotMatch(w({ change: 'roof', urgent: 'it leaks', interim: 'put a tarp on the roof' }), /temporary work that stops/);
  assert.doesNotMatch(w({ change: 'roof' }), /cannot wait|one reply/);
}
assert.doesNotMatch((await import('./change-request.mjs')).changeRequestLetter({ interim: 'Please let me know whether work may begin' }), /I may Please/);
// 只是被要病历、没申请什么（2026-12-23，1jlftp9）
{
  const w = (x) => changeRequestLetter({ state: 'Oklahoma', today: '2026-12-23', ...x });
  const son = w({ change: 'service', disability: true, records: true, person: 'my son' });
  assert.match(son, /request for my son's medical records[\s\S]*questions 17 and 18[\s\S]*January 6, 2027[\s\S]*Withdraw the request for medical records/);
  assert.doesNotMatch(son, /a change to my home|I need this|PTSD|undefined/);
  const ramp = w({ change: 'other', details: 'a ramp at the front step', disability: true, person: 'My mother' });
  assert.match(ramp, /because of a disability of my mother\. I ask/);
  assert.match(ramp, /from a health care provider/);
  assert.match(w({ change: 'service', details: 'bins brought in', disability: true, person: 'my wife' }), /that my wife needs because of a disability/);
  assert.match(w({ change: 'ac', disability: true, person: '<b>x' }), /I need this because of a disability\. I ask/);
}
console.log('urgent approval tests passed');
{
  const { changeRequestLetter: w } = await import('./change-request.mjs');
  const x = w({ change: 'screens', noStandards: true, similar: 'the same screens at units 4 and 9.' });
  assert.match(x, /written standards you use/);
  assert.match(x, /already in place here: the same screens at units 4 and 9\. Please tell me whether those were approved, when, and under which standard or variance\. If mine is treated differently/);
  assert.doesNotMatch(w({ change: 'screens' }), /standards you use|already in place/);
}
{
  const { changeRequestLetter: w } = await import('./change-request.mjs');
  const x = w({ change: 'fence', applied: 'March 3', silent: true, limit: '30 days after a complete application, section 7.2.' });
  assert.match(x, /has to decide, as I read it: 30 days after a complete application, section 7\.2\. Tell me the date you count from/);
  assert.doesNotMatch(x, /how many days the governing documents|and the time limit for deciding/);
  assert.match(w({ change: 'fence', applied: 'March 3' }), /how many days the governing documents/);
}
{
  const { changeRequestLetter: w } = await import('./change-request.mjs');
  assert.match(w({ noRule: true }), /did not find a rule against this\.[\s\S]*tell me the document and the section/);
  assert.doesNotMatch(w({ noRule: true, denied: 'May 2' }), /If a rule limits this/);
  assert.doesNotMatch(w({}), /did not find a rule/);
}
{
  const { changeRequestLetter: w } = await import('./change-request.mjs');
  assert.match(w({ change: 'fence', built: true }), /The work is already done\.[\s\S]*Review it as you would have before the work\.[\s\S]*hold any fine/);
  assert.doesNotMatch(w({ change: 'fence', built: true, approval: 'May 2' }), /already done/);
  assert.match(w({ change: 'fence', denied: 'yes' }), /My request was denied\.[\s\S]*exact rule or guideline/);
}
{
  const { changeRequestLetter: w } = await import('./change-request.mjs');
  const x = w({ denied: 'May 2', why: 'sound travels up.', answer: 'my unit is on the ground floor and I will add an underlayment' });
  assert.match(x, /The reason I was given: sound travels up\.\nMy answer to that: my unit is on the ground floor[\s\S]*whether my answer above settles the concern/);
  assert.doesNotMatch(w({ why: 'x', answer: 'y' }), /reason I was given|My answer/);
}
{
  const { changeRequestLetter: w } = await import('./change-request.mjs');
  assert.match(w({ change: 'animal', records: true }), /questions 17 and 18[\s\S]*I will give the reliable confirmation/);
  assert.doesNotMatch(w({ change: 'fence', records: true }), /medical records/);
}
{
  const { changeRequestLetter: w } = await import('./change-request.mjs');
  assert.match(w({ change: 'solar', state: 'California' }), /within 45 days of receipt is deemed approved/);
  assert.doesNotMatch(w({ change: 'solar', state: 'Ohio' }), /45 days/);
}
{
  const { changeRequestLetter: w } = await import('./change-request.mjs');
  assert.match(w({ change: 'solar', state: 'Michigan' }), /§559\.311[\s\S]*may proceed with the installation/);
  assert.match(w({ change: 'solar', state: 'Colorado' }), /sixty days is deemed approved/);
  assert.match(w({ change: 'solar', state: 'Minnesota' }), /§500\.216/);
  assert.match(w({ change: 'solar', state: 'Illinois' }), /165\/30[\s\S]*ten business days/);
  assert.doesNotMatch(w({ change: 'fence', state: 'Michigan' }), /559/);
}
{
  const { changeRequestLetter: w } = await import('./change-request.mjs');
  assert.match(w({ change: 'solar', state: 'Virginia' }), /§55\.1-1820\.1/);
  assert.match(w({ change: 'solar', state: 'Wisconsin' }), /§236\.292\(2\)/);
  assert.doesNotMatch(w({ change: 'fence', state: 'Wisconsin' }), /236\.292/);
}
{
  // 2026-12-22 帖子 1cak352：残障住户收不回垃圾桶，被罚款，还要为代收付钱。
  const { changeRequestLetter: w } = await import('./change-request.mjs');
  const l = w({ change: 'service', details: 'have maintenance bring my trash bins in on collection day', fee: 'a weekly charge', fined: true, state: 'Texas', today: '2026-12-22' });
  assert.match(l, /3604\(f\)\(3\)[\s\S]*question 11[\s\S]*no charge[\s\S]*Hold the fines[\s\S]*question 15[\s\S]*3610/);
  assert.match(l, /What I need: have maintenance/);
  assert.doesNotMatch(l, /change to my home|209\.005|\.\./);
  assert.doesNotMatch(w({ change: 'service', state: 'California' }), /4765/);
  assert.doesNotMatch(w({ change: 'fence', fee: '$20', fined: true }), /question 11|Hold the fines/);
}

// 批过了，换董事后叫他重来，又不给标准（10lyef3）
{
  const p = changeRequestLetter({ change: 'screens', details: 'a screen enclosure on my 10x10 porch', approval: '2019', noStandards: true, similar: 'The 2019 approval for this same porch screen', state: 'Florida', today: '2026-12-23' });
  assert.match(p, /confirm its approval of a porch or patio screen\.[\s\S]*the approval came from the association\. I attach a copy\./);
  assert.match(p, /1\. Tell me in writing[\s\S]*2\. Send me the written standards the rules refer to[\s\S]*3\. If the board believes the approval has expired/);
  assert.doesNotMatch(p, /4\. |Similar changes|If you disapprove/);
  assert.match(changeRequestLetter({ change: 'screens', details: 'a steel security door' }), /approve security screens or doors/);
}
{
  const { changeRequestLetter } = await import('./change-request.mjs');
  const out = changeRequestLetter({ approval: 'The prior board approved it twice by email', why: 'the new board says there is no approval', denied: 'yes', state: 'Florida' });
  assert.match(out, /already approved[\s\S]*I attach the written approval[\s\S]*that the approval stands/);
  assert.doesNotMatch(out, /reconsider|718|720/);
  assert.match(changeRequestLetter({ approval: 'May 3', denied: 'yes', why: 'the color' }), /reconsider/);
}

// 问过没人回才动工的：说问过（2026-12-23）
{
  const x = changeRequestLetter({ details: 'a shed on my lot', built: true, silent: true });
  assert.match(x, /I asked for approval and have not received a decision, so I am asking for one now\./);
  assert.doesNotMatch(x, /did not have the board's approval first|\nI have not received a decision\./);
}
// 107ta7y：近百户、三家已经是炭灰色、没有颜色清单。没说州也出信，不带州法；一起要标准的联名不提这一家。
{
  const x = changeRequestLetter({ change: 'roof', details: 'replace the roof in charcoal', denied: 'yes', noStandards: true, similar: 'at least three homes have the same charcoal roof', today: '2026-12-23' });
  assert.match(x, /reconsider its denial of my request for a roof repair or replacement\.[\s\S]*written standards[\s\S]*whether those were approved, when/);
  assert.doesNotMatch(x, /§|\[|\.\./);
  const together = changeRequestJointItems({ change: 'roof', noStandards: true });
  assert.equal(together.length, 4);
  assert.match(together[0], /roof colors/);
  assert.doesNotMatch(together.join(' '), /charcoal|\bmy\b/);
  assert.deepEqual(changeRequestJointItems({ change: 'roof' }), []);
  for (const a of [{ change: 'animal', noStandards: true }, { change: 'fence', noStandards: true, disability: true }]) assert.deepEqual(changeRequestJointItems(a), [], '残疾相关的不出联名');
  assert.equal(changeSaid('We got a fence approved before. We want to replace the roof with charcoal shingles.'), 'roof');
  assert.equal(changeSaid('I want to replace the roof and install solar panels'), '', '两件事不替他选');
  assert.equal(changeSaid('The roof leaks and nobody answers'), '');
}
// 1fsl4a0（北卡铁皮工具房）：会长事先说没问题，别家也有不合的；董事会说别家也在要求改。
{
  const x = changeRequestLetter({ change: 'shed', details: 'a metal shop in the same color as our house', denied: 'yes', why: 'the outbuilding must have the same exterior finish as the house', answer: 'we would accept siding on the front', told: 'the HOA president texted us that a metal shop would be no problem', similar: 'a metal shop with vinyl only on the front', state: 'North Carolina', today: '2026-12-23' });
  assert.match(x, /a shed, workshop or other outbuilding\./);
  assert.match(x, /What I was told before I applied: the HOA president texted us[^.]*\. I do not say this is an approval/);
  assert.match(x, /what changed between what I was told and the denial/);
  assert.match(x, /now approves, with the reasons if it does not\./);
  assert.match(x, /what the board requires of those homes, and by when\./);
  assert.doesNotMatch(x, /§|\[|\.\./);
  const together = changeRequestJointItems({ change: 'shed', similar: 'a metal shop', denied: true });
  assert.equal(together.length, 5);
  assert.match(together.join(' '), /homes already built and new requests can both meet/);
  assert.equal(changeSaid('We asked to put up a metal shop in the same color as the house'), 'shed');
  assert.equal(changeSaid('My shed was damaged by the roofers'), '');
}
// 2026-12-23 读帖 1ezdxww：新房围栏，57 天没回音，章程写逾期视为不批，市里要协会的信
{
  const base = { change: 'fence', details: 'a fence and concrete pads', applied: 'June 27', silent: true, today: '2026-12-23' };
  const l = changeRequestLetter({ ...base, urgent: 'my contractor is waiting and the dates are passing', limit: 'if the Declarant does not approve or disapprove within 30 days after receiving the plans, they are deemed disapproved', toldTime: 'the board has 60 days', permit: true, developer: true });
  assert.match(l, /^To the Declarant \(developer\), the Board of Directors and the manager\n/);
  assert.match(l, /approve a fence and the other work described below\./);
  assert.match(l, /by December 30, 2026/);
  assert.match(l, /they give 30 days to decide\./);
  assert.match(l, /letterhead that I can give to the permit office/);
  assert.match(l, /reconsider on the same plans/);
  assert.doesNotMatch(l, /deemed|treat a request as approved|temporary work|cannot wait/);
  const other = changeRequestLetter({ ...base, urgent: 'the roof leaks and the contractor is waiting', limit: '30 days, then deemed approved' });
  assert.match(other, /by December 26, 2026[\s\S]*treat a request as approved[\s\S]*temporary work[\s\S]*then deemed approved/);
  assert.match(other, /^To the Board of Directors and the manager\n/);
  assert.ok(cityWantsLetter('the city needs a letter from the HOA before it gives a permit'));
  assert.ok(!cityWantsLetter('The city sent me a letter about my grass. The HOA fined me.'));
  assert.ok(developerDecides("the neighborhood isn't finished yet"));
  assert.ok(!developerDecides('My builder left a crack in the wall. The HOA said no.'));
}
// 批准过又要拆（读帖 2026-12-23，1er04dy）
{
  const g = { change: 'other', details: 'plant a garden with seating on about 500 square feet of common area', approval: 'The board and the architectural committee approved my request three years ago', takeBack: 'return it to how it was', state: 'Texas', today: '2026-12-23' };
  const out = changeRequestLetter(g);
  assert.match(out, /The association approved a change on the common area, and I did the work relying on that approval/);
  assert.match(out, /do that work at its own cost/);
  assert.match(out, /§209\.0051\(h\)/);
  assert.doesNotMatch(out, /I am asking the board to approve|in writing\. The board|§209\.00505|\.\.|\[/);
  const own = changeRequestLetter({ ...g, change: 'fence', details: 'a six foot fence', takeBack: 'to remove the fence', approval: 'May 3, 2024', state: 'Ohio' });
  assert.match(own, /approved a fence, and I did/);
  assert.match(own, /now wants: remove the fence\./);
  assert.doesNotMatch(own, /common area|at its own cost|§/);
  // 没批准过，这一栏不改变普通的信
  assert.match(changeRequestLetter({ change: 'fence', takeBack: 'remove it' }), /asking the board to approve/);
  // 没说是书面的，不写成书面
  assert.doesNotMatch(changeRequestLetter({ approval: 'The board approved it at a meeting last spring' }), /approved this in writing|written approval/);
}
// 屋顶的水往门口流，檐沟被拒（2026-12-23，r/HOA 1ujfori）；厨房拆开了才想起外墙要批（1v1t59x）
{
  const { workUnderway } = await import('./change-request.mjs');
  const g = { change: 'gutter', details: 'A gutter along the roof edge above my patio', denied: 'yes', urgent: 'roof water keeps running toward my door', state: 'California', today: '2026-12-16' };
  assert.match(changeRequestLetter(g), /denial of my request for a gutter[\s\S]*what the association itself will do to keep the water from the roof away/);
  assert.doesNotMatch(changeRequestLetter({ change: 'fence', denied: 'yes' }), /water from the roof/);
  const w = changeRequestLetter({ change: 'vent', started: true, details: 'Move the range hood vent and close the old gas fireplace vent on the back wall', ruleText: 'any exterior change visible from the street', urgent: 'the kitchen is torn out and we have a toddler', state: 'Washington', today: '2026-12-16' });
  assert.match(w, /has started\. I had not realized[\s\S]*visible from the street\.[\s\S]*by December 23, 2026[\s\S]*If this needs no approval, say so in writing[\s\S]*carry on only with the work inside/);
  assert.doesNotMatch(w, /already done|hold any fine|stops the damage|\.\./);
  assert.ok(workUnderway("I'm terrified after starting a renovation that I didn't think needed their approval."));
  assert.ok(!workUnderway('We put up a fence without approval. It is already done.'));
}
// 在协会换的屋顶上开孔（2026-12-23，r/HOA 1uba9nh）：先把漏水和换屋顶多花的钱接过来，附上愿意签的协议
{
  const { onTheirRoof } = await import('./answer-change-request.mjs');
  assert.ok(onTheirRoof('Owners fix their own roofs but the Association will replace all roofs at the end of their life. We want two sun tunnels.'));
  assert.ok(!onTheirRoof('I own my roof and want solar panels.'));
  assert.ok(!onTheirRoof('The HOA will replace all roofs next year and we got a special assessment.'));
  assert.equal(changeSaid('We want two sun tunnels for more light'), 'skylight');
  const x = changeRequestLetter({ change: 'skylight', theirRoof: true, disability: true, person: 'my wife', details: 'Two 14 inch sun tunnels over the living room', state: 'Pennsylvania', today: '2026-12-16' });
  assert.match(x, /approve a skylight or sun tunnel[\s\S]*this should cost the other owners nothing[\s\S]*Leaks at or near the openings are mine[\s\S]*at my own expense[\s\S]*AGREEMENT ABOUT A CHANGE[\s\S]*allows two 14 inch sun tunnels over the living room/);
  assert.doesNotMatch(x, /undefined|\.\./);
  assert.doesNotMatch(changeRequestLetter({ change: 'fence' }), /AGREEMENT/);
}
// 一个董事说没有这份申请，物业说有（1w057yl）
{
  const { changeRequestLetter: c } = await import('./change-request.mjs');
  const x = c({ change: 'exterior', approval: 'last year', told: 'a director told me there was no application on file and to apply again' });
  if (!/mix-up[\s\S]*It was approved last year\.[\s\S]*one answer/.test(x) || /files may not have been passed/.test(x)) throw new Error(x);
}
// 门的颜色在单子上，董事会说忘了删（1whxk40）
{
  const { changeRequestLetter: c } = await import('./change-request.mjs');
  const x = c({ change: 'exterior', details: 'paint my front door Revel Blue', onList: true, alternatives: 'Bunglehouse Blue or one of three navy blues', denied: 'yes' });
  if (!/current written list[\s\S]*happy with any of these: Bunglehouse Blue[\s\S]*send me the minutes[\s\S]*send it to every owner/.test(x)) throw new Error(x);
}
// 自己来补手续的，不追问邻居（1yaoium）；拒空调的问样子和声音（1yeryq5）
{
  const { changeRequestLetter: c } = await import('./change-request.mjs');
  const x = c({ change: 'screens', details: 'screens on our lanai', built: true, similar: 'the townhomes next door have the same screens' });
  if (!/review mine by the same one/.test(x) || /whether those were approved/.test(x)) throw new Error(x);
  if (!/looks or sounds/.test(c({ change: 'ac', denied: 'yes' }))) throw new Error('ac');
}
// 先问再花钱（9m76dd）；协会自己催的活、照某一户做（5buvpd）
{
  const { changeRequestLetter: c } = await import('./change-request.mjs');
  const a = c({ change: 'exterior', asking: true, details: 'replace my front door and frame', urgent: 'the frame has come away from the wall', ruleText: 'the front door must be the original one' });
  if (!/^To the Board[\s\S]*Before I apply or pay[\s\S]*master association[\s\S]*keep the home safe/.test(a) || /asking the board to approve/.test(a)) throw new Error(a);
  if (/Before I apply/.test(c({ change: 'exterior', asking: true, applied: 'May 3' }))) throw new Error('applied');
  const b = c({ change: 'exterior', noticed: true, copyHome: 'the paint at 14 Elm Street' });
  if (!/own notice asks me[\s\S]*14 Elm Street[\s\S]*on hold while you decide[\s\S]*names and codes/.test(b)) throw new Error(b);
}
// 过了期限才拒（bitu5x）、定做的窗（djpnds）、窗框留到下次换（cdr8mc）、邻居支持（d8upuw）
{
  const { changeRequestLetter: c, overDays: o } = await import('./change-request.mjs');
  const limit = 'if not approved or disapproved in writing within thirty days it is automatically approved';
  if (o('February 28', 'April 4', limit) !== 35 || o('February 28', 'March 30', limit) || o('Sept 16', 'Oct 15', 'twenty (20) business days') || o('last week', 'April 4', limit) || o('December 1', 'January 20', limit)) throw new Error('days');
  const x = c({ change: 'fence', applied: 'February 28', denied: 'April 4', limit });
  if (!/is 35 days[\s\S]*approved when that time ran out/.test(x)) throw new Error(x);
  if (/ran out/.test(c({ change: 'fence', applied: 'February 28', denied: 'April 4', limit: '30 days' }))) throw new Error('silence');
  const w = c({ change: 'exterior', denied: 'October 15', willMatch: true, support: '41 owners signed' });
  if (!/on this condition[\s\S]*maker's drawing[\s\S]*41 owners signed/.test(w)) throw new Error(w);
  if (!/stay until it next needs replacing/.test(c({ change: 'exterior', denied: 'yes', built: true })) || /not a precedent/.test(c({ change: 'exterior', built: true }))) throw new Error('stay');
}
// 声明书里准许（dvgmsu）、装的跟批的不一样（gwopma）、又来要样品（fck1ca）
{
  const { changeRequestLetter: c } = await import('./change-request.mjs');
  const x = c({ change: 'fence', denied: 'yes', applied: '60 days ago', allows: 'section 5.3 allows three-board fences', wants: 'a cut sample' });
  if (!/I applied 60 days ago\.[\s\S]*section 5\.3[\s\S]*which document controls[\s\S]*list all of it in one reply/.test(x)) throw new Error(x);
  const y = c({ change: 'exterior', approval: 'May 3', denied: 'June 9', differs: 'Austin stone, because the approved stone was sold out' });
  if (!/differs from what was approved: Austin stone[\s\S]*Change the approval to cover/.test(y)) throw new Error(y);
}
// 等了多少天（i0q4lh），和批准那句的接法
{
  const { waitedDays } = await import('./change-request.mjs');
  assert.equal(waitedDays('October 27', '15 days', '2026-12-23'), 57);
  assert.equal(waitedDays('December 15', '15 days', '2026-12-23'), 0);
  assert.equal(waitedDays('last month', '15 days', '2026-12-23'), 0);
  assert.equal(waitedDays('October 27, 2025', '15 days', '2026-12-23'), 0);
  assert.equal(waitedDays('October 27', '', '2026-12-23'), 0);
}
// 第四批（jpwrbt、k2pq7x、kv9vy7、j7d0zx、ixu1t4、lmgc6f）
{
  const { changeRequestLetter: c } = await import('./change-request.mjs');
  const today = '2026-12-23';
  const mid = c({ change: 'exterior', details: 'a patio', approval: 'October 1', takeBack: 'A new design, a county letter and the contractor license', started: true, today });
  assert.match(mid, /paid for materials and started the work/);
  assert.match(mid, /not from one member/);
  assert.doesNotMatch(mid, /leave the work in place/);
  assert.match(c({ change: 'exterior', approval: 'October 1', takeBack: 'remove it', today }), /did the work relying[\s\S]*leave the work in place/);
  assert.match(c({ change: 'fence', noBoard: true, developer: true, today }), /hand it to the first board/);
  assert.match(c({ change: 'exterior', permitFirst: true, today }), /pay for the permit twice/);
  const w = c({ change: 'exterior', codeBars: 'aluminum windows do not meet the energy code', common: true, today });
  assert.match(w, /can no longer be used or bought: aluminum/);
  assert.match(w, /who replaces them, who pays/);
  assert.match(c({ change: 'exterior', pending: 'windows, March 3, denied; paint, April 10, no answer', today }), /Answer each request in one reply/);
  assert.match(c({ change: 'interior', asking: true, today }), /1\. Whether this needs approval at all/);
  assert.match(c({ change: 'interior', built: true, sound: 'attached underlayment', today }), /photos/);
  if (process.argv.includes('--print')) console.log(mid, '\n====\n', w);
}
// 第五批
{
  const { changeRequestLetter: c } = await import('./change-request.mjs');
  const f = c({ change: 'fence', applied: 'July 31, 2026', silent: true, limit: '30 days, after that approval is no longer required', today: '2026-09-04' });
  assert.match(f, /35 days as of today/);
  assert.match(f, /time to decide has ended/);
  assert.doesNotMatch(f, /If you disapprove|If the governing documents treat/);
  assert.doesNotMatch(c({ change: 'fence', applied: 'August 20, 2026', silent: true, limit: '30 days, after that approval is no longer required', today: '2026-09-04' }), /has ended/);
  assert.match(c({ change: 'other', denied: 'yes', decider: 'the president, who is also the neighbor who objects', today: '2026-12-23' }), /no personal stake/);
  assert.match(c({ change: 'other', details: 'a ramp', disability: true, closingOn: 'October 29', today: '2026-09-23' }), /We close on October 29[\s\S]*take effect on the day I become the owner[\s\S]*temporary ramp/);
  assert.match(c({ change: 'exterior', sameAgain: true, appFee: '$50 to the management company', today: '2026-12-23' }), /needs no application[\s\S]*\$50 to the management/);
  assert.match(c({ change: 'solar', denied: 'yes', why: 'panels must be on the back', today: '2026-12-23' }), /each side of the roof/);
  if (process.argv.includes('--print')) console.log('#####', f);
}
// 装错颜色（r2iaod）、批过又叫停而屋顶开着（sj66az）
{
  const { changeRequestLetter: c, wrongWorkLetter } = await import('./change-request.mjs');
  const today = '2026-12-23';
  const b = c({ change: 'roof', built: true, wrongBy: 'charcoal shingles ordered, brown installed', today });
  assert.match(b, /something other than what I ordered/);
  assert.match(b, /hold the contractor to it/);
  assert.doesNotMatch(b, /I did not have the board's approval first/);
  const w = wrongWorkLetter({ wrongBy: 'charcoal shingles ordered, brown installed', today });
  assert.match(w, /I did not choose the change/);
  assert.match(w, /December 30, 2026/);
  assert.equal(wrongWorkLetter({}), null);
  const u = c({ change: 'ac', approval: 'December 1', takeBack: 'stop the work', started: true, urgent: 'the roof is open and we have no heat', today });
  assert.match(u, /by December 25, 2026/);
  assert.match(u, /weathertight/);
  if (process.argv.includes('--print')) console.log('#####', b, '\n====\n', w, '\n====\n', u);
}
{
  const { changeRequestLetter: c } = await import('./change-request.mjs');
  assert.match(c({ change: 'exterior', denied: 'yes', anyOk: true, today: '2026-12-23' }), /Name one color or product/);
  assert.match(c({ change: 'interior', built: true, badTest: 'the test was for a concrete floor', today: '2026-12-23' }), /does not fit our building[\s\S]*compare like with like/);
}
console.log('approval taken back tests passed');

// 师傅已经在等（2026-12-23，1kjbds8）：另写一封给他，不让他先开工，不许诺日期。
{
  const { waitingContractorLetter } = await import('./change-request.mjs');
  assert.equal(waitingContractorLetter({ details: 'a water softener' }), null);
  const l = waitingContractorLetter({ waitingFor: 'The plumber has bought the softener.', details: 'a water softener beside the house', name: 'Lee' });
  assert.match(l, /Please do not start yet[\s\S]*The plumber has bought the softener\.\n[\s\S]*written price stays the same[\s\S]*one page I can give the board/);
  assert.doesNotMatch(l, /undefined|FretGone|\.\./);
  assert.match(waitingContractorLetter({ waitingFor: 'x', denied: 'yes' }), /has not approved it/);
}

// 合租只为分担开支：不写残疾便利，不提 HUD 投诉（2026-12-23）。
{
  const l = changeRequestLetter({ change: 'service', disability: true, details: 'a roommate living in my unit to share its costs', denied: 'yes', state: 'Florida' });
  assert.doesNotMatch(l, /disability|HUD|3604|3610/i);
  assert.match(changeRequestLetter({ change: 'service', disability: true, details: 'a roommate who helps me bathe and dress', denied: 'yes' }), /disability/i);
  assert.match(changeRequestLetter({ change: 'service', disability: true, details: 'trash bins brought in', denied: 'yes' }), /disability/i);
}

// 动物：HUD 2026-05-22 只认受过训练的，信里改写法院两年（2026-12-24）。
{
  const { changeRequestLetter: w } = await import('./change-request.mjs');
  const a = w({ change: 'animal', state: 'Ohio', today: '2026-12-24' });
  assert.match(a, /civil action under the Fair Housing Act in federal or state court within two years \(42 U\.S\.C\. §3613\(a\)\(1\)\(A\)\)/);
  assert.doesNotMatch(a, /HUD|Housing and Urban Development, which|§3610/);
  assert.match(w({ change: 'service', disability: true, today: '2026-12-24' }), /within one year \(42 U\.S\.C\. §3610\)/);
}
