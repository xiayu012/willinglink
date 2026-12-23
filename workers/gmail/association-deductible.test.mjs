import assert from 'node:assert/strict';
import { DEDUCTIBLE_LAW, deductibleLawLine, deductibleToBoard, deductibleToOwnInsurer, deductibleToTenant } from './association-deductible.mjs';
import sweep from './law-sweeps/association-deductible.mjs';

const post = { state: 'Texas', condo: true, happened: 'A fire damaged my unit', when: 'December 4', amount: '$5,000', ownDeductible: '$1,000', tenant: true, hoaName: 'Pecan Row Condominiums', name: 'Dana Reed', home: 'Unit 14', today: '2026-12-23' };
for (const l of [deductibleToBoard({}), deductibleToOwnInsurer({}), deductibleToTenant({}), deductibleToBoard(post), deductibleToOwnInsurer(post), deductibleToTenant(post)]) assert.doesNotMatch(String(l), /\[|undefined|null|FretGone|\n\n\n|\.\./);

const b = deductibleToBoard(post);
assert.match(b, /A fire damaged my unit on December 4\.\nI understand I may be asked to pay the deductible on the association's insurance policy, \$5,000\./);
assert.match(b, /Repairs first:\n1\.[\s\S]*Then, by January 6, 2027:\n2\. Quote the section[\s\S]*5\. Do not add the amount to my account/);
assert.match(b, /§82\.111\(k\)[\s\S]*common expense/);
assert.doesNotMatch(b, /If our community is a condominium|tenant|guest|candle/, '不替他把租客写进给董事会的信');
assert.match(deductibleToBoard({ ...post, billed: true, waiting: true }), /The repairs are waiting\.[\s\S]*Put the charge on hold/);
assert.match(deductibleToBoard({ ...post, shared: true }), /4\. More than one home[\s\S]*6\. Do not add/);

// 只管公寓的法，没说是公寓就加前提；两类小区都管的不加；没读到的州什么都不写
assert.match(deductibleLawLine('Texas'), /^If our community is a condominium: Under Tex/);
assert.match(deductibleLawLine('Connecticut'), /^Under Conn/);
assert.equal(deductibleLawLine('Ohio', true), '');
// 本州对业主不利、信里没话可引的：信里不写，步骤里告诉他本人
for (const s of ['Colorado', 'Louisiana']) { assert.equal(deductibleLawLine(s, true), ''); assert.ok(DEDUCTIBLE_LAW[s].can); }

const own = deductibleToOwnInsurer({ ...post, claim: 'H-221' });
assert.match(String(own), /about my claim H-221\. A fire[\s\S]*my own deductible of \$1,000 applies once[\s\S]*renters insurer to pay this back/);
assert.doesNotMatch(String(deductibleToOwnInsurer({ ...post, tenant: false })), /tenant/);
assert.equal(deductibleToOwnInsurer({ ...post, noPolicy: true }), null);

const ten = deductibleToTenant({ ...post, tenantName: 'Lee' });
assert.match(ten, /^Hello Lee,[\s\S]*policy, \$5,000, and the deductible on my policy, \$1,000[\s\S]*by December 30, 2026[\s\S]*do not have to say who was at fault/);
assert.doesNotMatch(ten, /your fault|negligen|you caused|legal action/i);

// 信里有话的州，都在全美普查里记成有，反过来也一样
assert.deepEqual(Object.keys(DEDUCTIBLE_LAW).sort(), Object.entries(sweep.where).filter(([, w]) => 'has' in w).map(([j]) => j).sort());
console.log('association deductible ok');
