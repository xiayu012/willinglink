import assert from 'node:assert/strict';
import { beforeYouBuyLetter, buyerAgentLetter } from './before-you-buy.mjs';

const blank = beforeYouBuyLetter({ today: '2026-12-23' });
assert.doesNotMatch(blank, /\[|\.\.|§|undefined|allowed with approval/);
assert.match(blank, /considering buying a home in your community\. I want/);
assert.match(blank, /by December 30, 2026\. Whether I make an offer/);

const dogs = beforeYouBuyLetter({ needs: 'keeping three dogs, each under 30 pounds; string lights on the back patio.', explain: 'when the association may enter a lot or a home', stage: 'looking', builder: true, property: '14 Heron Bend', hoaName: 'Heron Bend HOA', name: 'Luis Ortega', answerBy: 'January 8, 2027', today: '2026-12-23' });
assert.match(dogs, /1\. Keeping three dogs, each under 30 pounds\.\n2\. String lights on the back patio\.\n/);
assert.match(dogs, /decide now, to take effect if I buy the home/);
assert.match(dogs, /- When the association may enter a lot or a home\./);
assert.match(dogs, /If the builder or developer still controls the association/);
assert.match(dogs, /by January 8, 2027\. Whether I make an offer depends/);
assert.match(dogs, /\n\nLuis Ortega$/);
// 还不是业主：不许冒充业主，也不许把没成交的说成已成交
assert.doesNotMatch(dogs, /my home|I am the (new )?owner|FretGone/i);

const contract = beforeYouBuyLetter({ needs: 'parking a work van in the driveway', stage: 'contract', today: '2026-12-23' });
assert.match(contract, /under contract and have not closed yet/);
assert.match(contract, /whether this is allowed at this home/);
assert.match(contract, /before I close\.$/);
assert.doesNotMatch(contract, /builder|make an offer/);
// 担心协会的钱（1dvnhi5）
const money = beforeYouBuyLetter({ money: true, seen: 'The 2017 study shows $2M in reserves; the 2023 statement shows $286K', stage: 'contract', answerBy: 'January 4, 2027', today: '2026-12-23' });
assert.match(money, /I read the papers I was given\. The 2017 study[^\n]*\$286K\.\n\nBefore I decide[\s\S]*1\. What is in the reserve fund today[\s\S]*6\. Any lawsuit[\s\S]*To the seller, copied/);
assert.doesNotMatch(money, /I am an owner|my home|follow the association's rules|fine schedule|§|undefined|FretGone/);
const agent = buyerAgentLetter({ answerBy: '' });
assert.match(agent, /ends ____________\.[\s\S]*written extension[\s\S]*questionnaire/);
assert.doesNotMatch(agent, /undefined|§/);
console.log('before-you-buy tests passed');
