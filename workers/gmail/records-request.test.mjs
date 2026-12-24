import assert from 'node:assert/strict';
import { RECORDS, RECORDS_ANSWERS, RECORDS_LAWS, recordsRequestLetter } from './records-request.mjs';

const blank = recordsRequestLetter({});
assert.match(blank, /- the current budget, the latest annual financial statements/);
assert.doesNotMatch(blank, /under undefined|asked before|court/);
for (const state of Object.keys(RECORDS_LAWS)) assert.ok(recordsRequestLetter({ state }).includes(RECORDS_LAWS[state].citation), state);
for (const need of Object.keys(RECORDS)) for (const answer of ['', ...Object.keys(RECORDS_ANSWERS)]) assert.doesNotMatch(recordsRequestLetter({ need: [need], answer, state: 'Ohio' }), /\[|undefined|\.\./, `${need} ${answer}`);
const full = recordsRequestLetter({ need: ['ledger'], which: 'the 2023 roof contract.', answer: 'summary', asked: 'by email on March 3', state: 'Illinois', court: true, name: 'Dana Cole' });
assert.match(full, /- the 2023 roof contract\n- the bank statements/);
assert.match(full, /I have asked before: by email on March 3\. I was given a summary\./);
assert.match(full, /I may ask the court or the enforcing agency/);
// 点了名就不再默认要整套财务记录
assert.doesNotMatch(recordsRequestLetter({ which: 'the 2023 roof contract' }), /current budget/);
// 点名里已经说到的，不再叠同类的一整套；没说到的照旧。要挂号信的州不写“回复这封邮件”。
{
  const w = recordsRequestLetter({ need: ['financial', 'governing', 'minutes', 'contract', 'reserves'], which: 'the budget for the past three years, the minutes, current contracts and the latest reserve study', state: 'Colorado' });
  assert.equal(w.split('\n').filter((l) => l.startsWith('- ')).length, 3);
  assert.match(w, /recorded declaration/);
  assert.doesNotMatch(w, /authorized the decision|reply to this email/);
  assert.match(recordsRequestLetter({ need: ['minutes'], state: 'Ohio' }), /authorized the decision[^]+reply to this email/);
}
// 要章程时请协会写明还有没有别的；点名已经说到章程的，不再叠一遍
{
  const g = recordsRequestLetter({ need: ['governing'], which: 'The recorded CC&Rs and all amendments', answer: 'promised', state: 'Ohio' });
  assert.equal(g.split('\n').filter((l) => l.startsWith('- ')).length, 1);
  assert.match(g, /\n4\. Tell me in writing whether any other recorded document applies to my home/);
  assert.match(recordsRequestLetter({ need: ['evidence', 'governing'] }), /\n4\. Keep any video[^\n]*\n5\. Tell me in writing/);
  assert.doesNotMatch(recordsRequestLetter({ need: ['ledger'] }), /\n4\. /);
}
// 加州才引阳台检查和储备金计划的条文
assert.match(recordsRequestLetter({ need: ['inspection'], state: 'California' }), /§5551/);
assert.doesNotMatch(recordsRequestLetter({ need: ['inspection'], state: 'Florida' }), /§5551/);
// 董事会写给物业经理的两种
assert.match(recordsRequestLetter({ need: ['openitems'] }), /^Hi,\n\nOn behalf of the board/);
assert.match(recordsRequestLetter({ need: ['evidence'] }), /4\. Keep any video/);
// 对方把文件发回来时，收信程序靠原信认出要的是什么，才会帮着读（received-records.mjs）：每一种勾选都要认得出。
{
  const { asksForRecords } = await import('./received-records.mjs');
  const { RECORDS } = await import('./records-request.mjs');
  for (const need of Object.keys(RECORDS).filter((k) => !['utilities', 'openitems'].includes(k))) assert.ok(asksForRecords(recordsRequestLetter({ need: [need], state: 'Ohio' })), need);
}
console.log('records request tests passed');
{
  const { recordsRequestLetter: w } = await import('./records-request.mjs');
  assert.match(w({ state: 'Nevada' }), /\$25 for each day/);
  assert.match(w({ state: 'New Mexico' }), /§47-16-5/);
  assert.doesNotMatch(w({ state: 'Ohio' }), /a day|civil penalty/);
}
{
  const { recordsRequestLetter: w } = await import('./records-request.mjs');
  assert.match(w({ state: 'Guam' }), /§45121/);
  assert.match(w({ state: 'Puerto Rico' }), /Ley 129-2020/);
}
{
  // 公寓只引公寓法；没说是哪类就两条都写明各管谁；只管业主协会的罚则不写进公寓的信。
  const { recordsRequestLetter: w, CONDO_RECORDS_LAWS, RECORDS_LAWS: base } = await import('./records-request.mjs');
  for (const [state, law] of Object.entries(CONDO_RECORDS_LAWS)) {
    assert.ok(base[state], state);
    const condo = w({ state, condo: true });
    assert.ok(condo.includes(`under ${law.citation}, as applicable`), state);
    assert.ok(!condo.includes(base[state].citation), `${state} 公寓信引了 HOA 的法`);
    assert.ok(w({ state }).includes(`${base[state].citation} (homeowners associations) or ${law.citation} (condominiums)`), state);
  }
  assert.doesNotMatch(w({ state: 'Texas', condo: true }), /209\.005/);
  assert.match(w({ state: 'Texas' }), /Forward copies of these records/);
  assert.doesNotMatch(w({ state: 'New Mexico', condo: true }), /\$50/);
  assert.match(w({ state: 'Nevada', condo: true }), /116\.31175/);
  assert.match(w({ state: 'Virginia', condo: true, purpose: 'to see what the dues increase pays for.' }), /Why I am asking: to see what the dues increase pays for\.\n/);
  // 弗州要写用途：他没说就留一格，不替他编（2026-12-24 改：原来整行不写，回话却说留了空）。
  assert.match(w({ state: 'Virginia', condo: true }), /Why I am asking: \[your reason/);
}
{
  // 业主要记录的信和协会回信那边是两张表：同一个州、同一种房子，条号必须是同一条（2026-12-23：四个州对不上，独栋的信引了公寓法）。
  const { RECORDS_LAWS: own, CONDO_RECORDS_LAWS: unit } = await import('./records-request.mjs');
  const { REPLY_LAW } = await import('./records-reply-rules.mjs');
  const same = (a, b) => (b.match(/\d[\w.,:-]*\d\w*/g) ?? []).some((n) => a.includes(n.replace(/,$/, '')));
  // 波多黎各引的是同一部法的不同条；加州、内华达是连号。
  for (const [state, law] of Object.entries(own)) if (REPLY_LAW[state]?.hoa) assert.ok(same(law.citation, REPLY_LAW[state].hoa.cite), `${state}: ${law.citation} / ${REPLY_LAW[state].hoa.cite}`);
  for (const [state, law] of Object.entries(unit)) if (REPLY_LAW[state]?.condo) assert.ok(same(law.citation, REPLY_LAW[state].condo.cite), `${state}: ${law.citation} / ${REPLY_LAW[state].condo.cite}`);
  for (const [state, rule] of Object.entries(REPLY_LAW)) if (rule.condo) assert.ok(unit[state], `${state} 的公寓法没放进 CONDO_RECORDS_LAWS`);
}
{
  const { recordsRequestLetter: w } = await import('./records-request.mjs');
  assert.match(w({ state: 'Indiana', house: true }), /without a charge, as the law says below/);
  assert.doesNotMatch(w({ state: 'Indiana', house: true }), /32-25-8-8|tell me the amount/);
  assert.match(w({ state: 'Tennessee', house: true }), /under Tenn\. Code §48-66-102, as/);
  assert.match(w({ state: 'Tennessee', condo: true }), /under Tenn\. Code §66-27-417, as/);
}

// 经过里说了没人回，不再说第二遍（2026-12-23）
assert.doesNotMatch(recordsRequestLetter({ asked: 'by email; the association has not answered', answer: 'none' }), /I have not had an answer/);
assert.match(recordsRequestLetter({ asked: 'by email on March 3', answer: 'none' }), /March 3\. I have not had an answer\./);
{
  // 业主名单（2026-12-23，15xszmo）：单独一段，排在法条和后果后面，不说“有权”；不愿给就请协会转给每一户；只要名单时不带财务记录。
  const { noRoster, ownersVote } = await import('./records-request.mjs');
  const w = recordsRequestLetter({ need: ['governing', 'roster'], state: 'New York', court: true, name: 'Ana Ruiz', home: '12 Oak Lane' });
  assert.ok(w.indexOf('- The list of owners') > w.indexOf('I may ask the court') && w.indexOf('- The list of owners') > w.indexOf('§621'));
  assert.match(w, /please forward this letter to every owner instead, and tell me the date it went out\.\n\nPlease reply/);
  const only = recordsRequestLetter({ need: ['roster'], state: 'New York' });
  assert.doesNotMatch(only, /§|budget|right|entitled/);
  assert.equal(recordsRequestLetter({ need: ['ledger'] }).includes('list of owners'), false);
  for (const s of ['The board wants all owners to ratify the 1988 bylaws.', 'They are asking us to vote on a loan', 'Members will vote next month', 'There is an owner vote on the amendment', '董事会要全体业主投票追认章程']) assert.ok(ownersVote(s), s);
  for (const s of ['The board voted to raise dues.', 'The board members voted on it. Owners were upset.', 'They raised dues without a vote of the owners', 'My neighbors are loud', '']) assert.ok(!ownersVote(s), s);
  assert.ok(noRoster("Please don't ask for the owner list") && !noRoster('I do not have the budget'));
}

// 加州：别人的装修申请和照片不在 §5200 的清单里，不能写成依法可看。
{
  const x = recordsRequestLetter({ state: 'California', condo: true, which: "the upstairs neighbor's flooring application and photos" });
  assert.doesNotMatch(x, /- the upstairs neighbor/);
  assert.match(x, /- the minutes of the board/);
  assert.match(x, /do not claim it is on the statute/);
  assert.match(recordsRequestLetter({ state: 'California', which: 'the 2023 roof contract' }), /- the 2023 roof contract/);
}

// 纽约房主协会：查账信带上 N-PCL §621(e-1)；公寓和别的州不带。
{
  const ny = recordsRequestLetter({ need: ['financial'], state: 'New York', house: true });
  assert.match(ny, /§621\(e-1\)/);
  assert.doesNotMatch(recordsRequestLetter({ need: ['financial'], state: 'New York', condo: true }), /621\(e-1\)/);
  assert.doesNotMatch(recordsRequestLetter({ need: ['financial'], state: 'Ohio' }), /621/);
}

// 2026-12-24 线上实测：弗州查账信里“记录逾期不给……”连着两段；回话说信里给用途留了空，其实没有。
const va = recordsRequestLetter({ need: ['financial'], state: 'Virginia', court: true });
assert.equal(va.match(/If the records are not provided/g).length, 1);
assert.match(va, /Why I am asking: \[your reason/);
assert.match(recordsRequestLetter({ need: ['financial'], state: 'Virginia', purpose: 'to see where dues go' }), /Why I am asking: to see where dues go\./);
assert.doesNotMatch(recordsRequestLetter({ need: ['financial'], state: 'Texas' }), /Why I am asking/);
