import assert from 'node:assert/strict';
import { JURISDICTIONS, SWEEPS } from './law-sweeps.mjs';
import { whereElse } from './state-offices.mjs';
import { OFFICE_STATES, stateOffice } from './state-office.mjs';

const where = SWEEPS.find((s) => s.topic.startsWith('州级受理业主对协会投诉的部门')).where;
for (const j of JURISDICTIONS) {
  const o = stateOffice(j);
  // 记录里“有”的，必须都读过原文并写了条件；没读过的不许说有。
  assert.equal(OFFICE_STATES.includes(j), Boolean(where[j].has), j);
  if (where[j].has) assert.ok(where[j].read && o.office && o.cite && o.covers && o.can && o.first, `${j}: 要读过原文，并写明管什么、能做什么、先做什么`);
  else assert.ok(where[j].none ? o.none : o.unsure, j);
}
assert.match(stateOffice('Virginia').first, /complaint procedure/);
assert.match(stateOffice('Illinois').can, /only if both agree/);
assert.match(stateOffice('Florida').covers, /not homeowners associations/);
assert.match(stateOffice('New Jersey').office, /Community Affairs/);
assert.match(stateOffice('New Jersey').covers, /does not decide the dispute/);
assert.ok(stateOffice('Ohio').none);
assert.ok(stateOffice('Nowhere').error);
// 跟进邮件里“还能找谁”：相关的州写明部门，不相干的事和没有部门的州只写回来找我们
assert.match(whereElse('Virginia', 'account').join('\n'), /Ombudsman[^]*30 days[^]*\$25[^]*fretgone\.com/);
for (const [st, about] of [['Ohio', 'repair'], ['Florida', 'repair'], ['Hawaii', 'fine']]) assert.equal(whereElse(st, about).length, 1, st);
assert.match(whereElse('Florida', 'fine').join('\n'), /condominiums only/);
console.log('state office tests passed');
