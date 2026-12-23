import assert from 'node:assert/strict';
import { restartingHoa, restartLawyer, restartLetter } from './hoa-restart.mjs';

const today = '2026-12-23';
for (const p of [{}, { filed: 'back', state: 'Ohio' }, { filed: 'fresh', state: 'Alaska' }, { filed: 'unsure', state: 'Guam' }]) {
  for (const x of [restartLetter({ ...p, today }), restartLawyer({ ...p, today })]) assert.doesNotMatch(x, /\[|undefined|\.\.|null|FretGone/);
}
const all = { state: 'Missouri', status: 'it was administratively dissolved in 2003', bigOwner: 'one owner holds 13 of the 22 homes', hoaName: 'Elm Court', name: 'Ana', today };
const l = restartLetter(all);
assert.match(l, /^To every owner in Elm Court[\s\S]*shows it as administratively dissolved in 2003[\s\S]*One owner holds 13 of the 22 homes, so owners should see[\s\S]*No dues, fines or late fees for the years[\s\S]*by January 6, 2027/);
// 还不知道恢复没恢复，不引“等于没断过”；恢复了才引；另立新公司要给出接权力的那份登记件
assert.doesNotMatch(l, /§/);
assert.match(restartLetter({ ...all, filed: 'back' }), /§355\.716/);
assert.match(restartLetter({ ...all, filed: 'fresh' }), /papers of the new association, and the recorded document that gives it the powers/);
assert.doesNotMatch(restartLetter({ ...all, filed: 'fresh' }), /§/);
assert.match(restartLawyer(all), /Is §?.*355\.716.* the right law[\s\S]*did it expire[\s\S]*6\. How are votes counted[^\n]*13 of the 22 homes\.\n7\./);

for (const [x, want] of [
  ["We're trying to resurrect an HOA that was dormant when the founder died.", true],
  ['The HOA was administratively dissolved. HOA is being reformed. One homeowner says the new HOA is totally voluntary.', true],
  ['Our HOA was dissolved in 2018. A small group of neighbors hired a lawyer to reinstate the HOA and they are demanding back dues.', false],
  ['Our HOA has been defunct for years. A few people are trying to restart enforcement in the HOA.', false],
  ['The inactive HOA is trying to reactivate and wants me to remove my fence.', false],
  ['Our HOA raised dues again.', false],
]) assert.equal(restartingHoa(x), want, x);
console.log('hoa-restart tests passed');
