import assert from 'node:assert/strict';
import { claimsExempt, exemptionAsk, EXEMPTION_STATES } from './small-community-exemption.mjs';
import { boardVoteAsks, foreclosureConditions, letterText } from './account-dispute.mjs';
import { recordsRequestLetter } from './records-request.mjs';
import { JURISDICTIONS } from './law-sweeps.mjs';

// 读帖 16zcs2y：科罗拉多，协会说会费低所以不受州法管；108 户被交给律师
const p = { state: 'Colorado', kind: 'hoa', exempt: true, problems: ['missing', 'fees', 'lawsuit', 'collection'], details: 'The new manager never cashed my February check, added $500, and the lawyer sued after I paid in August', name: 'Lee Poe' };
const x = letterText(p);
assert.match(x, /Low dues alone do not decide that[\s\S]*§38-33\.3-116[\s\S]*recorded page that sets that limit/);
assert.match(x, /majority of the board votes to refer it in a recorded vote[\s\S]*withdraw that step/);
assert.match(x, /To the directors: this decision is yours[\s\S]*next board meeting/);
assert.match(x, /six months of common expense assessments[\s\S]*must be dismissed/);
assert.doesNotMatch(x, /undefined|FretGone|—/);
assert.match(foreclosureConditions('Colorado'), /§38-33\.3-316\(11\)/);

// 没有这个说法就不提；别的“exempt”不算
assert.doesNotMatch(letterText({ ...p, exempt: false }), /exempt/);
for (const t of ['The manager says they are exempt from the Colorado HOA act.', 'They claim the HOA is not subject to CCIOA', "They say the state law does not apply to our community, the act doesn't apply to the association"]) assert.ok(claimsExempt(undefined, t), t);
for (const t of ['I asked to be exempt from the late fee.', 'The board exempted two directors from dues', 'The late fee law is not followed', '']) assert.ok(!claimsExempt(undefined, t), t);

// 没有催收就没有投票那两条；别的州不写法条、不说必须撤回
assert.doesNotMatch(letterText({ state: 'Ohio', problems: ['fees'] }), /To the directors/);
assert.doesNotMatch(boardVoteAsks('Ohio').join(' '), /§|withdraw/);
assert.match(boardVoteAsks('California')[0], /§5673/);

// 各州都通顺；公寓一律用通用问法；特拉华不能说“会费低不算数”
for (const s of JURISDICTIONS) for (const k of ['hoa', 'condo']) assert.doesNotMatch(exemptionAsk(s, k), /undefined|\.\.| {2}/);
assert.ok(EXEMPTION_STATES.every((s) => JURISDICTIONS.includes(s)));
assert.doesNotMatch(exemptionAsk('Colorado', 'condo'), /§/);
assert.doesNotMatch(exemptionAsk('Delaware'), /Low dues alone/);

// 要文件的信里同样有
const r = recordsRequestLetter({ state: 'Colorado', need: ['meetings'], exempt: true });
assert.match(r, /request under the bylaws/);
assert.match(r, /4\. You have said the association is exempt/);
assert.doesNotMatch(recordsRequestLetter({ state: 'Colorado', need: ['meetings'] }), /exempt/);
console.log('small-community exemption tests passed');
if (process.argv.includes('--print')) console.log(x, '\n=====\n', r);
