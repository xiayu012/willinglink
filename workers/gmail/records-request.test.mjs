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
// 加州才引阳台检查和储备金计划的条文
assert.match(recordsRequestLetter({ need: ['inspection'], state: 'California' }), /§5551/);
assert.doesNotMatch(recordsRequestLetter({ need: ['inspection'], state: 'Florida' }), /§5551/);
// 董事会写给物业经理的两种
assert.match(recordsRequestLetter({ need: ['openitems'] }), /^Hi,\n\nOn behalf of the board/);
assert.match(recordsRequestLetter({ need: ['evidence'] }), /4\. Keep any video/);
// 对方把账目文件发回来时，收信程序靠原信认出这是要账目的，才会帮着看（financial-records.mjs）
{
  // 直接读那两条正则：整个模块要装 pdf 库才能加载。
  const { readFileSync } = await import('node:fs');
  const src = readFileSync(new URL('./financial-records.mjs', import.meta.url), 'utf8');
  const re = (name) => new RegExp(src.match(new RegExp(`const ${name} = /(.+)/i;`))[1], 'i');
  for (const need of ['financial', 'ledger', 'reserves']) {
    const body = recordsRequestLetter({ need: [need], state: 'Ohio' });
    assert.match(body, re('FINANCIAL_RECORD_TERMS'), need);
    assert.match(body, re('REQUEST_TERMS'), need);
  }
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
  assert.doesNotMatch(w({ state: 'Virginia', condo: true }), /Why I am asking/);
}
