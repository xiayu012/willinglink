// 业主一起定每月会费（2026-12-23）：选出哪一档、各州走哪一步、信里有没有假话。
import assert from 'node:assert/strict';
process.env.FRETGONE_MATTER_SECRET = 'test';
const { countHomes, duesPick, homeDues, homesOf, pickLine, tierCost, tierText } = await import('./owner-survey-count.mjs');
const { directorMail, inviteMail, sharedMail, surveyRemindMail, surveyResultMail } = await import('./owner-survey.mjs');
const { DUES, stepLine } = await import('./dues-rules.mjs');
const { assessmentPlan, planNotes } = await import('./special-assessment-rules.mjs');
const { ballotText, rowsOf, tally, thresholdLines, voteHomes } = await import('./special-assessment-letter.mjs');
const { nextStep, ownerLetter, startMail } = await import('./special-assessment.mjs');
const { MEETING_STATES } = await import('./special-meeting-states.mjs');

// 选哪一档：过半数撑得起的最高那档，票散在三档也定得下来
const options = [{ cost: 90, does: 'mowing', leaves: 'the road' }, { cost: 120, does: 'mowing and the road.', leaves: '' }, { cost: 150, does: 'all of it' }].map((o) => ({ ...o, per: 'month', text: tierText(o) }));
assert.deepEqual(options.map((o) => o.text), ['Pays for mowing. Leaves undone: the road.', 'Pays for mowing and the road.', 'Pays for all of it.']);
const homes = homesOf(Array.from({ length: 12 }, (_, i) => ({ id: String(i), role: 'owner', home: String(i), unit: `Lot ${i}` })));
const count = (...n) => countHomes(options, homes, n.flatMap((k, c) => Array.from({ length: k }, () => c)).map((choice, i) => ({ home: String(i), choice })));
const cost = (...n) => duesPick(options, count(...n))?.cost ?? null; // (都不选, 90, 120, 150)
assert.equal(cost(0, 4, 3, 3), 120, '4/3/3：选 120 或更高的有 6 户');
assert.equal(cost(0, 5, 0, 5), 90, '一半对一半不算过半，不往上涨');
assert.equal(cost(0, 4, 0, 5), 150);
assert.equal(cost(1, 6, 2, 1), 90, '多数宁愿少交，就少交');
assert.equal(cost(5, 2, 2, 1), null, '一半以上都不选：没有结果');
assert.equal(cost(0, 0, 0, 0), null);
assert.equal(duesPick([options[2], options[0], options[1]], countHomes([options[2], options[0], options[1]], homes, [0, 1, 2].map((h) => ({ home: String(h), choice: 3 }))))?.cost, 120, '写的先后不影响');
assert.equal(pickLine(duesPick(options, count(1, 4, 3, 3))), '$120 a month has the most support: 6 of the 10 homes that picked an amount chose it or a higher one.');
assert.equal(pickLine(duesPick(options, count(0, 1, 0, 4))), '$150 a month has the most support: 4 of the 5 homes that picked an amount chose it.');

// 份额不同：按份额分，平均数不变
const weights = { 0: 10, 1: 20, 2: 30 };
assert.deepEqual([0, 1, 2].map((h) => homeDues(90, weights, h)), [45, 90, 135]);
assert.equal(tierCost(90, weights, '2'), '$135 a month for your home ($90 on average)');
assert.equal(tierCost(90, undefined, '2'), '$90 a month');

// 信：业主发起的写业主的名字，不冒充董事会；董事发起的写董事会；都说清现在还没改谁的会费
const base = { ref: 'abcdefghij', hoa_name: 'The Oak Hill HOA', question: 'What should each home pay in monthly dues?', background: '', options, stage: 'open', close_text: 'Friday, January 15, 2027 at 9:00 PM EST', share_note: 'See you there.' };
const p = { id: 'a'.repeat(20), role: 'owner', name: 'Sam', unit: 'Lot 2', home: '2', email: 'sam@example.com' };
const starter = { id: 'z'.repeat(20), role: 'board', name: 'Ana Ruiz', starter: true };
for (const by of ['owner', 'board']) {
  const s = { ...base, dues: { by, name: 'Ana Ruiz', state: 'Virginia', kind: 'hoa', now: 90 } };
  const c = count(0, 4, 3, 3);
  for (const m of [inviteMail(s, p, starter, 12), surveyRemindMail(s, p, false), sharedMail(s, p, c)]) {
    assert.equal(/The board of|for the board|board sees/i.test(m.body), by === 'board', `${by}: ${m.body}`);
    assert.doesNotMatch(m.body, /undefined|null|NaN/);
  }
  const inv = inviteMail(s, p, starter, 12).body;
  assert.ok(inv.includes('1. $90 a month. Pays for mowing. Leaves undone: the road.') && inv.includes('They are $90 a month today') && inv.includes('does not change what anyone owes'));
  assert.match(surveyResultMail(s, starter, c).body, by === 'owner' ? /bring it to the board/ : /director starts the step/);
  assert.match(surveyResultMail(s, { ...starter, starter: false }, c).body, /director starts the step/);
  assert.match(directorMail(s, { id: 'b'.repeat(20) }, starter).body, by === 'owner' ? /Ana Ruiz, an owner,/ : /for the board of/);
}

// 各州走哪一步
const plan = (state, kind, now, monthly, extra = {}) => assessmentPlan({ state, kind, homes: 40, total: monthly * 40, docs: 'silent', dues: { now, monthly }, ...extra });
const mode = (...a) => plan(...a).mode;
assert.deepEqual([mode('Arizona', 'hoa', 100, 120), mode('Arizona', 'hoa', 100, 121), mode('Arizona', 'condo', 100, 101)], ['board', 'approve', 'reject'], '亚利桑那：刚好 20% 不用投票');
assert.deepEqual([plan('Arizona', 'hoa', 100, 130).base, plan('California', 'hoa', 100, 130).base], ['all', 'voting']);
const ca = plan('California', 'hoa', 100, 130);
assert.deepEqual([ca.mode, ca.secret, ca.quorumPct, ca.dueMin, ca.dueMax], ['approve', true, 50, 30, 60]);
assert.equal(mode('California', 'condo', 100, 115), 'board');
assert.deepEqual([mode('Kentucky', 'hoa', 100, 115), mode('Kentucky', 'hoa', 100, 116), mode('Kentucky', 'condo', 100, 200)], ['board', 'reject', 'board']);
assert.equal(plan('New Hampshire', 'condo', 100, 110).pct, 200 / 3);
assert.deepEqual([mode('Louisiana', 'hoa', 100, 110), mode('Louisiana', 'hoa', 100, 110, { homes: 25 })], ['approve', 'board']);
assert.deepEqual([plan('Illinois', 'condo', 100, 116).petition, plan('Illinois', 'hoa', 100, 116).petition, plan('Illinois', 'condo', 100, 115).petition], [{ pct: 20, days: 21 }, { pct: 20, days: 14 }, null]);
assert.match(plan('Utah', 'hoa', 100, 110).after, /51 percent/);
assert.equal(plan('Florida', 'hoa', 100, 200).after, '');
assert.match(plan('Florida', 'condo', 100, 116).after, /substitute budget/);
assert.deepEqual([mode('Idaho', 'hoa', 100, 110), mode('Idaho', 'hoa', 100, 110, { docs: 'none' })], ['approve', 'board']);
// 文件要求业主投票：按文件；只有加州和肯塔基法条压过文件
assert.deepEqual([plan('Virginia', 'hoa', 100, 110, { docs: 'vote', docsPct: 67 }).fromDocs, plan('Kentucky', 'hoa', 100, 120, { docs: 'vote', docsPct: 67 }).fromDocs], [true, false]);
// 降会费也走同一步；降不触发涨幅那道线
assert.equal(mode('Arizona', 'hoa', 100, 60), 'board');
// 否决制：没人投就生效；过半数全体反对才倒
const nc = plan('North Carolina', 'hoa', 100, 130);
const forty = Array.from({ length: 40 }, (_, i) => ({ home: String(i), unit: `Lot ${i}`, weight: 1 }));
const no = (n) => Array.from({ length: n }, (_, i) => ({ home: String(i), yes: false }));
assert.deepEqual([tally(nc, forty, [], true).outcome, tally(nc, forty, no(20), true).outcome, tally(nc, forty, no(21), true).outcome], ['passed', 'passed', 'failed']);
assert.ok(Object.keys(DUES).every((x) => MEETING_STATES.includes(x)));

// 56 个辖区、两种房、涨和降、文件三种说法：每封信都写得出来，不提摊派，不许诺没发生的事
const BAD = /undefined|NaN|null|\[object|Infinity|—|special assessment/;
const person = { ...p, id: 'c'.repeat(20), home: '0' };
for (const state of MEETING_STATES) for (const kind of ['condo', 'hoa']) for (const monthly of [80, 110, 200]) for (const docs of ['silent', 'none', 'vote']) for (const byWeight of [false, true]) {
  const data = { project: `monthly dues of $${monthly}`, reason: 'It pays for the road.', ifNot: '', total: monthly * 40, reserves: 0, other: 0, budget: 0, improvement: false, docs, docsPct: 67, docsBase: 'all', quorumPct: 0, installments: 1, dueOn: '2027-04-01', byWeight, meeting: { at: '2027-02-10T01:00:00Z', tz: 'America/Chicago', when: 'Tuesday, February 9, 2027, 7:00 PM CST', url: 'https://meet.example/x' }, name: 'Pat Doe', role: 'President', dues: { now: 100, monthly, lines: 'Road: $20,000\nReserves: $10,000', survey: 'x' } };
  const c = { ref: 'abcdefghij', state, kind, hoa_name: 'Oak Hill', stage: 'draft', data };
  const pl = assessmentPlan({ ...data, state, kind, homes: 40 });
  assert.ok(pl.noticeMin <= pl.noticeMax && !pl.emergency, state);
  const hs = forty.map((h, i) => ({ ...h, weight: byWeight && i === 0 ? 2 : 1 }));
  for (const k of ['notice', 'levy', 'failed', 'withdrawn']) {
    const m = ownerLetter(k, { ...c, data: { ...data, result: { passed: k === 'levy', on: '2027-02-10', text: pl.mode === 'board' ? '' : '30 for' } } }, pl, hs, person, rowsOf(c, hs, '0'));
    assert.doesNotMatch(m.subject + m.body, BAD, `${state} ${kind} ${k}\n${m.body}`);
    if (k === 'notice') assert.ok(m.body.includes('Reserves: $10,000') && m.body.includes('a month from April 1, 2027'), m.body);
    if (!byWeight && k === 'levy') assert.ok(m.body.includes(`Your home (Lot 2): $${monthly} a month from`), m.body);
  }
  assert.doesNotMatch([...planNotes({ ...data, state }, pl), ...thresholdLines(pl, voteHomes(c, hs)), stepLine(pl), ballotText(c, pl, person, monthly), startMail(c, person.id).body, nextStep({ ...c, stage: 'failed' }, pl, {}, '2027-01-01'), nextStep({ ...c, stage: 'closed', data: { ...data, leviedOn: '2027-02-11' } }, pl, {}, '2027-01-01')].join('\n'), BAD, `${state} ${kind}`);
}
assert.equal(countHomes([{ cost: 120, does: 'the road', text: tierText({ does: 'the road' }) }], homes, []).rows[0].text, '$120 a month. Pays for the road.', '计票里先写金额');
{
  // 没读到州法的地方不说“法律要求”，也不说“这些法律不管老小区”。
  const data = { state: 'Texas', kind: 'condo', docs: 'silent', monthly: 120, dues: { now: 90, monthly: 120 } };
  assert.doesNotMatch(planNotes(data, assessmentPlan(data)).join('\n'), /Owners need|Some of these laws/);
}
console.log('monthly dues tests passed');
