import assert from 'node:assert/strict';
import { AMENDMENT_CONDO_ONLY, amendmentLaw, amendmentLawLine } from './amendment-recorded.mjs';
import { petJointItems, petRuleLetter } from './home-rules.mjs';
import { closingCompanyLetter, petAllowedWhenBought } from './pet-bought.mjs';

const said = 'My mom bought a condo in Sun City, Arizona a month ago with her small dog. The CC&Rs we got before closing say pets are allowed. Now the president says no pets.';
assert.equal(petAllowedWhenBought(said), true);
assert.equal(petAllowedWhenBought('I bought in 2019 with my Labrador. The HOA says he is over the weight limit and is not allowed.'), false);
assert.equal(petAllowedWhenBought('We are buying a condo. The CC&Rs say pets are not allowed.'), false);
assert.equal(petAllowedWhenBought('Our CC&Rs allow two dogs. The board now wants to ban them.'), false);

const a = { issue: 'bought', state: 'Arizona', condo: true, pet: 'one small dog', boughtWhen: 'closed in November 2026', documents: 'The CC&Rs I was given say pets are allowed in the home and on a leash outside', told: 'The president told me that a ban passed 11 to 9 at the annual meeting', offer: 'keep her on a leash; pick up after her', name: 'Ana Reyes', home: '12 Elm Street', today: '2026-12-23' };
const body = petRuleLetter(a);
assert.match(body, /The CC&Rs I was given say pets are allowed[^\n]* I bought with those documents in hand\./);
assert.match(body, /Under A\.R\.S\. §33-1227\(C\), an amendment to the condominium's declaration takes effect only when it is recorded\./);
assert.match(body, /confirm in writing that the declaration I was given still applies/);
assert.match(body, /stay for the rest of its life[\s\S]*- Keep her on a leash\.\n- Pick up after her\./);
assert.doesNotMatch(`${body}${petRuleLetter({ issue: 'bought' })}`, /[[\]]|undefined|FretGone|\. \./);
assert.doesNotMatch(petRuleLetter({ ...a, condo: false }), /§/); // 亚利桑那这一条只管公寓
assert.equal(amendmentLaw('Ohio', true), null);
assert.match(amendmentLawLine('Nevada'), /community's declaration takes effect only when it is recorded/);
assert.equal(amendmentLawLine('Texas'), '');
assert.ok(AMENDMENT_CONDO_ONLY.includes('Arizona') && !AMENDMENT_CONDO_ONLY.includes('Nevada'));
const closing = closingCompanyLetter(a);
assert.match(closing, /at 12 Elm Street \(closed in November 2026\)[\s\S]*title search[\s\S]*Ana Reyes$/);
assert.doesNotMatch(closing, /FretGone/);
for (const x of petJointItems({ issue: 'bought', today: '2026-12-23' })) assert.ok(x.length < 300 && !x.includes(':'));
console.log('pet bought ok');
