import assert from 'node:assert/strict';
import { handleRepairMail, repairClock, repairDueEmail, repairLetter, repairReference, repairState } from './repair.mjs';

// 不填也能发：没有方括号，读得通
const blank = repairLetter({ today: '2026-12-11' });
assert.doesNotMatch(blank, /\[/);
assert.match(blank, /^To the Board of Directors\n\nI am asking in writing for a repair\./);
assert.match(blank, /1\. Tell me in writing, by 2026-12-25, when the repair will be done\./);

// 填了：时间线、损失、上门时间都写进去
const full = repairLetter({ problem: 'rain comes in at the balcony door', where: 'Unit 3B', firstReported: 'March 2023', history: '- May 2023, text to the president\nJune 2026, board meeting', damage: 'warped flooring', access: 'weekdays after 5 p.m.', hoaName: 'Bay Vista HOA', name: 'Ana Ruiz', home: 'Unit 3B', today: '2026-12-11' });
assert.match(full, /^To the Board of Directors, Bay Vista HOA\n\nI am asking in writing for a repair: rain comes in at the balcony door, at Unit 3B\.\nFirst reported: March 2023\.\n\nSince then:\n- May 2023, text to the president\n- June 2026, board meeting\n\nIt is already causing damage: warped flooring\./);
assert.match(full, /5\. Tell me whether the association has reported this loss to its insurance company\./);
assert.doesNotMatch(blank, /insurance company/);
assert.match(full, /You can reach the area weekdays after 5 p\.m\.\n/);
assert.doesNotMatch(full, /\.\./); // 不出现双句号
assert.match(full, /\n\nAna Ruiz\nUnit 3B$/);

const subject = 'Repair request — California [FG-RP-ab12cd34]';
assert.equal(repairReference(subject), 'ab12cd34');
assert.equal(repairState(subject), 'California');
assert.equal(repairState(`Re: ${subject}`), null);

// 到期：加州给 meet-and-confer，其它州给跟进信
assert.match(repairDueEmail('x', { state: 'California', sent_on: '2026-12-11' }).body, /Civil Code §5915, I request to meet and confer/);
assert.match(repairDueEmail('x', { state: 'Connecticut', sent_on: '2026-12-11' }).body, /within 7 days when it will be done/);
assert.match(repairDueEmail('x', { state: 'Connecticut', sent_on: '2026-12-11' }).body, /agenda of the next board meeting/);
assert.match(repairDueEmail('x', { state: 'Connecticut', sent_on: '2026-12-11' }).body, /Bring others into it[\s\S]*FG-GA-[a-z0-9]{8}[\s\S]*home insurer[\s\S]*mailto:\?cc=contact%40fretgone\.com&subject=Claim%20notice/);

// 流程
const rows = new Map(), out = [];
const db = (strings, ...v) => {
  const q = strings.join('?').replace(/\s+/g, ' ').trim();
  if (q.startsWith('insert into fretgone.funnel_event')) return Promise.resolve([]);
  if (q.startsWith('insert into fretgone.repair_case')) { rows.set(v[0], { reference: v[0], owner_email: v[1], state: v[2], due_on: v[4], stage: 'waiting' }); return Promise.resolve([{ reference: v[0] }]); }
  if (q.startsWith('select * from fretgone.repair_case')) return Promise.resolve([rows.get(v[0])].filter(r => r && r.owner_email === v[1] && r.stage !== 'closed'));
  if (q.startsWith("update fretgone.repair_case set stage='closed'")) { rows.get(v[0]).stage = 'closed'; return Promise.resolve([]); }
  throw new Error(q);
};
const deps = { db, sendPlain: async (to, m) => out.push({ to, ...m }), replyText: (b) => b, mailbox: 'contact@fretgone.com', today: '2026-12-11' };
await handleRepairMail({ ref: 'ab12cd34', subject, body: full, sender: 'ana@example.com' }, deps);
assert.equal(rows.get('ab12cd34').due_on, '2026-12-25');
assert.match(out[0].body, /Answer due by 2026-12-25/);
await handleRepairMail({ ref: 'ab12cd34', subject: `Re: ${subject}`, body: 'DONE', sender: 'board@example.com' }, deps);
assert.equal(out.length, 1); // 只认业主
await handleRepairMail({ ref: 'ab12cd34', subject: `Re: ${subject}`, body: 'Fixed today, thanks', sender: 'ana@example.com' }, deps);
assert.equal(rows.get('ab12cd34').stage, 'closed');
{
  const sent = [];
  await repairClock({ sql: (s) => Promise.resolve(s.join('?').includes("set stage='due_sent'") ? [{ reference: 'r1', owner_email: 'o@x', state: 'California', sent_on: '2026-12-11' }] : []), sendPlain: async (to, m) => sent.push({ to, ...m }), today: '2026-12-25' });
  assert.equal(sent[0].to, 'o@x');
}
console.log('repair tests passed');

// 2026-12-11 晚：急事两天
{
  const m = await import('./repair.mjs');
  const u = m.repairLetter({ problem: 'sewage backing up into the laundry room', urgent: true, cannot: "I can't use any water", tempFix: 'my plumber clear the line', today: '2026-12-11' });
  assert.match(u, /This is urgent\. Because of it, I can't use any water\./);
  assert.match(m.repairLetter({ problem: 'a leak', urgent: true, cannot: 'Use the ceiling area safely', today: '2026-12-11' }), /Because of it, I can't use the ceiling area safely\./);
  assert.match(u, /1\. Tell me by 2026-12-13 the date work will start and who will do it\./);
  assert.match(u, /2\. Until then, may I have my plumber clear the line at the association's cost\? Please answer yes or no\./);
  assert.doesNotMatch(m.repairLetter({ urgent: true, today: '2026-12-11' }), /\[|Because of it/);
  assert.equal(m.repairState('Urgent repair request — California [FG-RP-ab12cd34]'), 'California');
  assert.equal(m.isUrgentRepair('Urgent repair request — California [FG-RP-ab12cd34]'), true);
  assert.equal(m.isUrgentRepair('Re: Urgent repair request — California [FG-RP-ab12cd34]'), false);
  {
  const { repairDueEmail } = await import('./repair.mjs');
  assert.match(repairDueEmail('abc123', { state: 'Ohio', sent_on: '2026-12-01' }).body, /code enforcement[\s\S]*case number/);
}
{
  const { repairLetter } = await import('./repair.mjs');
  assert.match(repairLetter({ problem: 'roof leak', damage: 'ceiling stains' }), /code enforcement to inspect[\s\S]*my own home insurer/);
  assert.doesNotMatch(repairLetter({ problem: 'broken gate' }), /code enforcement|insurer/);
}
{
  const { repairLetter } = await import('./repair.mjs');
  assert.match(repairLetter({ problem: 'deck' }), /quote the provision of the governing documents/);
}
{
  const x = repairLetter({ problem: 'rats in the walls and ceiling', where: 'Unit 4' });
  assert.match(x, /5\. Have a licensed pest control company find and seal the entry points/);
  assert.match(x, /ask the city or county health department to inspect\./);
  assert.doesNotMatch(x, /home insurer/);
  const y = repairLetter({ problem: 'mice chewed the wiring', damage: 'dead outlets' });
  assert.match(y, /6\. Tell me whether the association has reported this loss/);
  assert.doesNotMatch(repairLetter({ problem: 'the bath tile is loose' }), /pest/);
  assert.match(repairLetter({ problem: 'squirrels in the attic' }), /pest control/);
  const z = repairLetter({ problem: 'the balcony floor is rotten', damage: 'soft boards', noFunds: true });
  assert.match(z, /5\. I was told there is no money for this repair\. Please tell me the current reserve balance/);
  assert.match(z, /6\. Tell me whether the association has reported this loss/);
}
console.log('urgent repair tests passed');
}

{
  const { repairLetter: r } = await import('./repair.mjs');
  assert.match(r({ problem: 'standing water', today: '2026-12-19' }), /4\. If anyone has already inspected/);
  assert.match(r({ problem: 'leak', urgent: true, damage: 'wet wall', today: '2026-12-19' }), /4\. If anyone[\s\S]*5\. Tell me whether the association has reported/);
}

{
  const { repairLetter: r } = await import('./repair.mjs');
  assert.match(r({ problem: 'flooding', others: 'units 4 and 7.', today: '2026-12-19' }), /Also affected: units 4 and 7\./);
  assert.doesNotMatch(r({ problem: 'flooding', today: '2026-12-19' }), /Also affected/);
}

{
  const { repairLetter: r } = await import('./repair.mjs');
  assert.match(r({ problem: 'gate is stuck open', today: '2026-12-19' }), /I will send this request to the other owners/);
  assert.doesNotMatch(r({ problem: 'leak', damage: 'wet wall', today: '2026-12-19' }), /send this request to the other owners/);
}

// 说要等大工程：要时间表，也要先做临时处理
{
  const w = repairLetter({ problem: 'hallway bulbs are out', waiting: true, today: '2026-12-19' });
  assert.match(w, /5\. I was told this has to wait for a larger project[\s\S]*how many bids[\s\S]*interim fix/);
  assert.doesNotMatch(repairLetter({ problem: 'hallway bulbs are out', today: '2026-12-19' }), /larger project/);
}

// 愿意自己做：先要书面许可、先说清谁付钱
{
  const w = repairLetter({ problem: 'the tree blocks my driveway', selfDo: true, today: '2026-12-19' });
  assert.match(w, /5\. If the association cannot do this by then[\s\S]*written permission[\s\S]*before I spend anything/);
  assert.doesNotMatch(repairLetter({ problem: 'x' }), /done myself/);
}
assert.match(repairLetter({ problem: 'x', where: 'By my driveway' }), /: x, by my driveway\./);
assert.match(repairLetter({ problem: 'x', where: 'The hallway' }), /: x, at the hallway\./);
assert.match(repairLetter({ problem: 'x', where: 'Unit 3B' }), /: x, at Unit 3B\./);

// 来过了没修好；几方互推
{
  const w = repairLetter({ problem: 'water comes up at the curb', redo: true, passedTo: 'the city and the builder.', today: '2026-12-19' });
  assert.match(w, /5\. Someone has already come[\s\S]*reopen this/);
  assert.match(w, /6\. I have been sent[\s\S]*: the city and the builder\.[\s\S]*one visit at the site/);
  assert.doesNotMatch(repairLetter({ problem: 'x' }), /already come|been sent/);
}

assert.match(repairLetter({ problem: 'x', doneAt: 'Buildings A and B' }), /5\. The same kind of work has already been done at Buildings A and B\.[\s\S]*which repairs come first/);
assert.match(repairLetter({ problem: 'x', paidFor: 'a special assessment in March 2024' }), /5\. Owners have already paid for this work \(a special assessment in March 2024\)\.[\s\S]*how much is left/);
assert.match(repairLetter({ problem: 'x', selling: true }), /5\. I am selling or refinancing[\s\S]*signed statement/);
assert.match(repairLetter({ problem: 'x', admitted: 'the manager\'s email of May 3' }), /5\. The association told me earlier that this is its responsibility: the manager's email of May 3\. If it now/);
assert.match(repairLetter({ problem: 'x', where: 'Facing the cul-de-sac' }), /: x, facing the cul-de-sac\./);
assert.match(repairLetter({ problem: 'x', unseen: true }), /5\. I was told that no one else could notice it[\s\S]*right specialist/);
assert.match(repairLetter({ problem: 'It smells. I get headaches', where: 'my bathroom' }), /for a repair at my bathroom\. The problem: It smells\. I get headaches\./);

// 读帖 1spuocm：AI 把名词栏填成整句也读得通；有损坏又不是头一处的，问协会事先知道什么；邻居可以联署。
{
  const { repairJointItems } = await import('./repair.mjs');
  const c = { problem: 'The rotted balcony beside my storage room has fallen apart underneath and left an open hole; a raccoon got in through it', where: 'The basement storage room', others: 'Many balconies in the building are rotting', doneAt: 'Other buildings in the community had balconies replaced last year', damage: 'ruined drywall', urgent: true, today: '2026-12-23' };
  const l = repairLetter(c);
  assert.match(l, /for a repair: the rotted balcony[\s\S]*got in through it\.\nWhere: the basement storage room\./);
  assert.match(l, /not only my home: many balconies in the building are rotting\./);
  assert.match(l, /already been done elsewhere: other buildings in the community had/);
  assert.match(l, /4\. If anyone[^\n]*earlier reports from owners[^\n]*who pays[\s\S]*dated photos before anything is covered/);
  assert.doesNotMatch(repairLetter({ problem: 'x', damage: 'y' }), /earlier reports/);
  assert.doesNotMatch(repairLetter({ problem: 'x', others: 'unit 4' }), /earlier reports|dated photos/);
  const items = repairJointItems(c);
  assert.equal(items.length, 4);
  assert.ok(items.every((x) => !/\.$|drywall/.test(x)));
  assert.deepEqual(repairJointItems({ problem: 'x' }), []);
}
// 水压掉了（2026-12-23，1du70tr）：请水管工量、查阀门、问同一条管上的邻居；别的报修不带
{
  const w = repairLetter({ problem: 'very low water pressure, only a trickle upstairs', urgent: true, today: '2026-12-23' });
  assert.match(w, /5\. Have a licensed plumber[^\n]*every valve that was closed is fully open again[^\n]*homes on the same line/);
  assert.doesNotMatch(blank, /licensed plumber/);
}
// 协会不修、又拖着不许业主自己出钱修（2026-12-23，1k6e51k）：许可的原话摆在信里，不再问“哪天修”；只说愿意自己修的照旧走原来那封。
{
  const a = { problem: 'The roof lets water in when ice builds up', where: 'my townhouse', damage: 'wet drywall', selfDo: true, putOff: 'It has to wait for the late June meeting because two seats change in May', crew: 'the roofer the association already uses', today: '2026-12-23' };
  const l = repairLetter(a);
  assert.match(l, /told: it has to wait[^\n]*\n[\s\S]*"The association permits the owner to have this repaired: the roof lets water in[^\n]*the roofer the association already uses[^\n]*Neither[^\n]*"/);
  assert.match(l, /1\. Decide this by January 6, 2027[\s\S]*2\. If the board believes it cannot decide before new directors[\s\S]*3\. Until you decide, allow a temporary cover/);
  assert.doesNotMatch(l, /when the repair will be done|undefined|FretGone/);
  assert.doesNotMatch(repairLetter({ ...a, putOff: 'no reason given' }), /new directors/);
  assert.match(repairLetter({ ...a, putOff: '' }), /when the repair will be done[\s\S]*willing to have it done myself/);
  assert.doesNotMatch(repairLetter({ ...a, selfDo: false }), /permits the owner/);
}
// 整栋楼的外墙漏水（2026-12-23，1kgdzqx）：不问哪天修好，要临时封住、谁来看整面墙、一份带钱的计划；只漏一家的照旧。
{
  const { hasLawyer } = await import('./shell-leak.mjs');
  const { repairJointItems } = await import('./repair.mjs');
  const a = { problem: 'Rain comes through the building\'s facade into my walls and ceilings', where: 'my unit', others: 'five to eight other units', damage: 'water marks', condo: true, state: 'Massachusetts', today: '2026-12-23' };
  const l = repairLetter(a);
  assert.match(l, /repair: rain comes through[\s\S]*1\. By January 6, 2027, have the places[\s\S]*2\. By the same date, tell me which engineer[\s\S]*5\. By February 21, 2027, give all owners one written plan[\s\S]*6\. Tell me which repairs inside[\s\S]*7\. Tell the owner of every affected home[\s\S]*8\. If this damage has not been reported/);
  assert.doesNotMatch(l, /when the repair will be done|undefined/);
  assert.match(repairLetter({ ...a, others: '' }), /when the repair will be done/);
  assert.match(repairLetter({ ...a, problem: 'the brick wall by the gate is leaning' }), /when the repair will be done/);
  assert.equal(repairJointItems(a).length, 4);
  assert.ok(hasLawyer('My lawyer asked for records') && hasLawyer('I hired a lawyer') && !hasLawyer('the association\'s lawyer wrote to me'));
}

// 2026-12-24：跟进日期跟信里写的一致（拖了几个月的急事信里给一周，不能按两天报没回音）
{
  const m = await import('./repair.mjs');
  const facts = { problem: 'water comes in under the window', urgent: true, damage: 'the floor has been wet for eight months', today: '2026-12-11' };
  const letter = m.repairLetter(facts);
  assert.equal(m.repairDays(facts), 7);
  assert.equal(m.dueInLetter(letter, '2026-12-11'), '2026-12-18');
  assert.equal(m.dueInLetter('> If I have no date by December\n> 18, 2026, I will ask', '2026-12-11'), '2026-12-18');
  assert.equal(m.dueInLetter('no deadline here', '2026-12-11'), null);
  await m.handleRepairMail({ ref: 'cd34ef56', subject: 'Urgent repair request — Minnesota [FG-RP-cd34ef56]', body: letter, sender: 'ana@example.com' }, deps);
  assert.equal(rows.get('cd34ef56').due_on, '2026-12-18');
}

// 明尼苏达 515B.3-107：引责任条文并索要书面维护计划，别的州不出现（读帖 1li6f3n）。
{
  const mn = repairLetter({ state: 'Minnesota', condo: true, problem: 'water comes through the outside wall', damage: 'the drywall is stained' });
  assert.match(mn, /§515B\.3-107\(a\) makes the association responsible/);
  assert.match(mn, /for communities created on or after August 1, 2017/);
  assert.match(mn, /preventative maintenance plan.*§515B\.3-107\(b\)/s);
  assert.match(repairLetter({ state: 'Oregon', condo: true, problem: 'the roof leaks' }), /ORS 100\.175\(4\)/);
  assert.match(repairLetter({ state: 'Oregon', problem: 'the roof leaks' }), /ORS 94\.595\(4\)/);
  assert.doesNotMatch(repairLetter({ state: 'Ohio', condo: true, problem: 'water comes through the outside wall' }), /515B/);
}

// 加州阳台：引 §4775(a)；与阳台无关、或别的州不带。
{
  assert.match(repairLetter({ state: 'California', condo: true, problem: 'the balcony waterproofing has failed' }), /§4775\(a\), unless the declaration/);
  assert.doesNotMatch(repairLetter({ state: 'California', problem: 'the roof leaks' }), /4775/);
  assert.doesNotMatch(repairLetter({ state: 'Oregon', problem: 'the balcony is rotting' }), /4775/);
}

// 新泽西公寓：引 §46:8B-14(a)；独栋协会、别的州不带。
{
  assert.match(repairLetter({ state: 'New Jersey', condo: true, problem: 'the building shut-off valve is broken' }), /§46:8B-14\(a\)/);
  assert.doesNotMatch(repairLetter({ state: 'New Jersey', condo: false, problem: 'the road is broken' }), /46:8B/);
  assert.doesNotMatch(repairLetter({ state: 'New York', condo: true, problem: 'a pipe leaks' }), /46:8B/);
}

// 自己垫钱止损的业主：信里问是否照付；协会收过的特别摊派不算。
{
  assert.match(repairLetter({ state: 'California', problem: 'a pipe burst', damage: 'carpet soaked, so I brought in a plumber and a restoration company' }), /will reimburse it/);
  assert.match(repairLetter({ problem: 'a pipe burst', history: 'I hired a restoration company on Sunday' }), /will reimburse it/);
  assert.doesNotMatch(repairLetter({ problem: 'a pipe burst', damage: 'carpet soaked' }), /reimburse it/);
  assert.doesNotMatch(repairLetter({ problem: 'a roof leak', paidFor: 'a special assessment in March' }), /reimburse it/);
}

// 保单中途换过：要的是出事那天生效的那一份（读帖 16sty37）。
{
  assert.match(repairLetter({ state: 'Ohio', condo: true, problem: 'water floods my unit', damage: 'carpet ruined' }), /in force on the date of the damage/);
}
