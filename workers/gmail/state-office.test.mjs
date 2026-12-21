import assert from 'node:assert/strict';
import { JURISDICTIONS, SWEEPS } from './law-sweeps.mjs';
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
assert.ok(stateOffice('Ohio').none);
assert.ok(stateOffice('Nowhere').error);
console.log('state office tests passed');
