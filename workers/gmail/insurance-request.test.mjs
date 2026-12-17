import assert from 'node:assert/strict';
import { insuranceRequestLetter } from './insurance-request.mjs';

const blank = insuranceRequestLetter({ today: '2026-12-17' });
assert.doesNotMatch(blank, /\[/);
assert.doesNotMatch(blank, /\.\./);
assert.doesNotMatch(blank, /§/);
assert.match(blank, /^To the Board of Directors and the manager\n\nI am writing to understand what the association insurance covers/);
assert.match(blank, /Please send me, by 2026-12-31:/);
assert.match(blank, /1\. A copy of the declarations page/);
assert.match(blank, /2\. The name and contact of the insurance agent/);

const ca = insuranceRequestLetter({ needs: ['coverage', 'premium', 'lender', 'claim', 'own'], claimNote: 'the October water loss', state: 'California', hoaName: 'Oak HOA', name: 'Ana', home: 'Unit 3', today: '2026-12-17' });
assert.match(ca, /§5300\(b\)\(9\)/);
assert.match(ca, /2\. A written statement of what the association policy covers in my unit/);
assert.match(ca, /3\. The claim number, the amount of the deductible and who is responsible for paying it under the governing documents, for the October water loss\./);
assert.match(ca, /4\. A certificate of insurance/);
assert.match(ca, /5\. The renewal quote or invoice/);
assert.match(ca, /6\. The name and contact of the insurance agent/);
assert.match(ca, /\n\nAna\nUnit 3$/);
assert.doesNotMatch(ca, /\.\./);
assert.doesNotMatch(insuranceRequestLetter({ state: 'Texas', needs: ['claim'], today: '2026-12-17' }), /§/);
// AI 读完保单后列出的缺口问题接进信里，排在经纪人那条前面
const ex = insuranceRequestLetter({ extraAsks: ['Does the master policy cover earthquake?', '  ', 'Is the deductible\nper building?'], today: '2026-12-17' });
assert.match(ex, /2\. Does the master policy cover earthquake\?\n3\. Is the deductible per building\?\n4\. The name and contact of the insurance agent/);
console.log('insurance-request tests passed');
