import assert from 'node:assert/strict';
import { damageChargeLaw } from './damage-charge.mjs';
import { followUpEmail, letterText } from './account-dispute.mjs';

const p = { state: 'Ohio', kind: 'condo', home_kind: 'condo', problems: ['blamed', 'newfee', 'chargeback', 'fees'], details: 'The association charged me for removing couches my neighbors left by the trash.', name: 'Ana', today: '2026-12-23' };
const l = letterText(p);
assert.match(l, /Please:\n1\. I did not do this\. Tell me what connects it to me: who reported it/);
assert.match(l, /whether it is called a fee, a reimbursement or a fine[\s\S]*§5311\.081\(C\)[\s\S]*right to a hearing/);
assert.match(l, /decision in writing by January 6, 2027/);
assert.match(l, /I will keep paying my regular dues\. I will not pay this charge without proof/);
// 钱已经收了，不再说“收钱之前”；新费用那条不重复问
assert.doesNotMatch(l, /Before any damage charge|authorizes this fee|within 30 days\.\n|undefined|\.\./);
assert.doesNotMatch(l, /§5312/);
// 没说是哪种房子：规矩一样的州两条都写；只有一部法有的州不写
assert.match(damageChargeLaw('Ohio'), /§5312\.11[\s\S]*§5311\.081/);
assert.match(damageChargeLaw('Virginia', 'hoa'), /§55\.1-1819[\s\S]*\$50/);
assert.equal(damageChargeLaw('Alabama', 'hoa'), '');
assert.equal(damageChargeLaw('Alabama'), '');
assert.match(damageChargeLaw('Vermont', 'condo'), /3-115\(e\)/);
assert.equal(damageChargeLaw('Georgia', 'hoa'), '');
// 加州用原来那条，不写两遍
assert.equal(letterText({ ...p, state: 'California', home_kind: 'hoa' }).match(/§5855,/g)?.length, 1);
// 没回音：要么拿出来，要么从账上去掉
const f = followUpEmail('ab12cd34', { problems: ['blamed'], state: 'Ohio', kind: 'hoa', letter_sent_on: 'December 23, 2026' }).body;
assert.match(f, /what connects the charge to me[\s\S]*take the charge and its interest off my account[\s\S]*record the vote/);
assert.doesNotMatch(f, /send the statement/);
console.log('damage-charge tests passed');
