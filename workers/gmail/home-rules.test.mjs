import assert from 'node:assert/strict';
import { aboutDogWalking, displayLetter, petJointItems, petRuleLetter, treeHazardLetter, treeRoadFireLetter, vehicleRuleLetter } from './home-rules.mjs';

for (const blank of [petRuleLetter({ today: '2026-12-18' }), displayLetter({ today: '2026-12-18' }), treeHazardLetter({ today: '2026-12-18' })]) {
  assert.doesNotMatch(blank, /\[|\.\.|§/);
  assert.match(blank, /^To the Board of Directors and the manager\n\nI am /);
  assert.match(blank, /by 2027-01-01:/);
}
const p = petRuleLetter({ issue: 'remove', pet: 'Biscuit, a 70 pound Labrador.', since: '2019', offer: 'I will keep him leashed in all common areas', hoaName: 'Oak HOA', name: 'Ana', home: '12 Elm St', today: '2026-12-18' });
assert.match(p, /demand that I remove my pet\.\nMy pet: Biscuit, a 70 pound Labrador, living here since 2019\./);
assert.match(p, /2\. The complaint and the evidence/);
assert.match(p, /What I propose: I will keep him leashed in all common areas\./);
assert.match(petRuleLetter({ issue: 'limit' }), /2\. How the rule has been applied to other households/);

// 让原有宠物留下（2026-12-22，r/HOA jzzbwp）：正式申请，不是只问规矩
{
  const d = { issue: 'stay', today: '2026-12-22' };
  const blank = petRuleLetter(d);
  assert.doesNotMatch(blank, /\[|\.\.|§|undefined|waive|abandon/i);
  assert.match(blank, /stay for the rest of their lives, as a written exception[\s\S]*1\. Confirm in writing[\s\S]*the limit applies to any new pet[\s\S]*by 2027-01-05/);
  const own = petRuleLetter({ ...d, pet: 'three small dogs', since: '2019', story: 'No one objected until a letter came last week', offer: 'keep them leashed; pick up after them.', state: 'Nevada', ruleWhen: 'newer' });
  assert.match(own, /My pets: three small dogs, living here since 2019\.\n\nNo one objected until a letter came last week\./);
  assert.match(own, /What I will do:\n- Keep them leashed\.\n- Pick up after them\.\n/);
  assert.match(own, /The limit was adopted or changed after the pets came to live here\. Nevada Revised Statutes §116\.318\(3\)/);
  // 规定本来就有、只是没管的：法条用不上，一条都不写；不知道的，写成“如果”
  assert.doesNotMatch(petRuleLetter({ ...d, state: 'Nevada', ruleWhen: 'older' }), /§/);
  assert.match(petRuleLetter({ ...d, state: 'California' }), /If the limit was adopted or changed after the pets came to live here, please note this: California Civil Code §4715\(c\)/);
  assert.match(petRuleLetter({ ...d, state: 'Oregon', ruleWhen: 'newer' }), /If our association is a condominium, please note this: Oregon/);
  assert.doesNotMatch(petRuleLetter({ ...d, state: 'Ohio', ruleWhen: 'newer' }), /§/);
  // 纽约市和新泽西老年住宅：和规定何时立的无关，但要本人符合才写
  assert.match(petRuleLetter({ ...d, state: 'New York', nyc: true, ruleWhen: 'older' }), /§27-2009\.1\(b\)[\s\S]*courts have disagreed on whether it covers condominiums/);
  assert.doesNotMatch(petRuleLetter({ ...d, state: 'New York' }), /§/);
  assert.match(petRuleLetter({ ...d, state: 'New Jersey', senior: true, ruleWhen: 'older' }), /§2A:42-104[\s\S]*this letter is my written notice/);
  assert.doesNotMatch(petRuleLetter({ ...d, state: 'New Jersey', senior: true, whose: 'all' }), /I am 62/);
  assert.doesNotMatch(petRuleLetter({ ...d, state: 'New Jersey' }), /§/);
  // 夏威夷的公寓业主还可以再养，信里不替他让掉
  assert.doesNotMatch(petRuleLetter({ ...d, state: 'Hawaii', condo: true }), /any new pet/);
  const all = petRuleLetter({ ...d, whose: 'all' });
  assert.match(all, /every pet that already lives in our community[\s\S]*living in the community on the date of this request, so that[\s\S]*Let each household register/);
  assert.doesNotMatch(all, /my pets|my home/i);
  assert.match(petRuleLetter({ issue: 'limit', state: 'California' }), /§4715\(c\)/);
  // 联名信：每条收信程序都读得回来（不超过 300 字、不带冒号）
  const items = petJointItems(d);
  const { obligationsLetterDraft } = await import('./financial-obligations.mjs');
  const { parseSpecialMeetingBody } = await import('./special-meeting.mjs');
  assert.deepEqual(parseSpecialMeetingBody(obligationsLetterDraft({ community: 'Oak HOA', items, name: 'Ana', home: '12 Elm St' })), { ...parseSpecialMeetingBody(''), community: 'Oak HOA', items, name: 'Ana', home: '12 Elm St' });
  assert.deepEqual(petJointItems({ issue: 'fee' }), []);
}

const f = displayLetter({ item: 'usflag', where: 'on my front porch', told: 'the manager said flags need approval', today: '2026-12-18' });
assert.match(f, /about the flag of the United States on my front porch\.\nWhat I was told: the manager said flags need approval\./);
assert.match(f, /Pub\. L\. 109-243, 4 U\.S\.C\. §5 note[\s\S]*Section 4 leaves in place any reasonable restriction/);
const h = displayLetter({ item: 'holiday', where: 'my front yard', duration: 'until January 6', today: '2026-12-18' });
assert.match(h, /about holiday decorations at my front yard\.\nI ask to keep it until January 6\./);
assert.doesNotMatch(h, /§|Flag Act/);

const tr = treeHazardLetter({ where: 'common', what: 'a dead oak leaning toward my roof', damage: 'a limb broke my gutter in November', today: '2026-12-18' });
assert.match(tr, /a tree on the common area that I believe is a hazard to my home\.\nWhat I see: a dead oak leaning toward my roof\.\nDamage so far: a limb broke my gutter in November\./);
assert.match(treeHazardLetter({ where: 'neighbor' }), /whether the association will require the owner to deal with it/);
const v = vehicleRuleLetter({ kind: 'work', vehicle: 'a Ford F-250 with my company logo', where: 'in my driveway', why: 'I am on call for my job', offer: 'I will park it behind the side gate', today: '2026-12-18' });
assert.match(v, /objection to my work vehicle, parked in my driveway\.\nThe vehicle: a Ford F-250 with my company logo\.\nWhy I park it here: I am on call for my job\./);
assert.match(v, /2\. How the rule defines this type of vehicle/);
assert.match(v, /What I propose: I will park it behind the side gate\./);
const vb = vehicleRuleLetter({ today: '2026-12-18' });
assert.doesNotMatch(vb, /\[|\.\.|§/);
assert.match(vb, /objection to my vehicle\.\n\nPlease send me, by 2027-01-01:/);
console.log('home-rules tests passed');

// 在哪里遛狗（2026-12-23，16skwok）：给董事会一条能答应的路，引业主使用公共部分的权利，邻居能一起签
{
  const d = { issue: 'walk', today: '2026-12-23' };
  const nj = petRuleLetter({ ...d, state: 'New Jersey', condo: true, where: 'The sidewalks', story: 'We may only walk dogs on the narrow driveway, where cars pass' });
  assert.match(nj, /walk their dogs on the sidewalks, under reasonable conditions/);
  assert.match(nj, /§46:8B-6[^\n]*Walking is what a sidewalk or path is for\./);
  assert.match(nj, /written notice that the current rule sends people and dogs among moving cars/);
  assert.doesNotMatch(nj, /city or county|\[|I may take/);
  // 独栋：新泽西没有对应条文，不引；问人行道归谁
  const hoa = petRuleLetter({ ...d, state: 'New Jersey' });
  assert.doesNotMatch(hoa, /§|moving cars/);
  assert.match(hoa, /whether the association or the city or county owns the sidewalks and shared paths/);
  assert.match(petRuleLetter({ ...d, state: 'Colorado' }), /§38-33\.3-302\.5\(1\)/);
  assert.doesNotMatch(petRuleLetter({ ...d, state: 'Florida', where: 'the grass behind Building 2' }), /Walking is what/);
  const items = petJointItems({ issue: 'walk', where: 'the sidewalks' });
  assert.equal(items.length, 4);
  for (const x of items) assert.ok(x.length <= 300 && !x.includes(':'), x);
  assert.equal(aboutDogWalking("The HOA made a rule that dogs are not allowed to be walked on the sidewalk, only on the driveway"), true);
  assert.equal(aboutDogWalking("They say my dog is over the weight limit. I walk every day on the sidewalk"), false);
  assert.equal(aboutDogWalking('A neighbor complained that my dog barks when I walk him'), false);
}

// 枝子伸过来、没危险：不说是隐患（2026-12-23）
{
  const o = treeHazardLetter({ where: 'neighbor', what: 'A tree on the neighboring lot hangs over about 300 square feet of my yard', today: '2026-12-23' });
  assert.match(o, /that grows over my lot\.[\s\S]*by December 30, 2026:|that grows over my lot\./);
  assert.doesNotMatch(o, /hazard|arborist|insurer/);
  assert.match(treeHazardLetter({ where: 'neighbor', what: 'a dead limb hangs over my yard' }), /hazard to my home/);
}

// 多年没人管、突然开始罚的车（读帖 2026-12-23，1gabejd）：请改规矩，改好之前不罚；不说规矩已经作废。
{
  const o = { kind: 'work', vehicle: 'a bucket truck', where: 'in my driveway', tolerated: 'I have parked it here for ten years and nobody objected', today: '2026-12-23' };
  const y = vehicleRuleLetter({ ...o, state: 'Pennsylvania' });
  assert.match(y, /for ten years and nobody objected\.\n[\s\S]*5\. When the board decided[\s\S]*6\. Put a change to this rule[\s\S]*7\. Until that is decided/);
  assert.match(y, /ask the other owners to sign a request for this change/);
  assert.doesNotMatch(y, /could not show me|waive|§|\.\./);
  assert.doesNotMatch(vehicleRuleLetter({ ...o, vehicle: 'my work pickup', state: 'Utah' }), /Put a change to this rule/);
  assert.doesNotMatch(vehicleRuleLetter({ ...o, tolerated: '' }), /Put a change to this rule/);
}

// 旗杆批过，后来只许挂国旗（2026-12-23，17t465i）
{
  const { displayJointItems, displayLetter } = await import('./home-rules.mjs');
  const x = displayLetter({ item: 'flag', where: 'on the flagpole at the front of my unit', approved: 'the flagpole, about 18 months ago', duration: 'ongoing: holiday and sports flags', today: '2026-12-23' });
  assert.match(x, /already approved this: the flagpole, about 18 months ago\. If it believes that approval was limited/);
  assert.match(x, /I ask to keep displaying it\./);
  assert.match(x, /treats them all the same/);
  assert.doesNotMatch(x, /for ongoing|undefined|\.\./);
  assert.doesNotMatch(displayLetter({ item: 'usflag' }), /treats them all|already approved/);
  assert.equal(displayJointItems({ item: 'flag' }).length, 3);
  assert.deepEqual(displayJointItems({ item: 'sale' }), []);
}

// 普通客车被当成商用车（2026-12-23，1i3q4ts）
{
  const o = { kind: 'mistaken', vehicle: 'my Mercedes passenger van', where: 'in the resident overnight stalls', proof: 'the title says passenger, it seats five and has no signs or tools', tolerated: 'I parked it here for a year', ruled: true, state: 'California', today: '2026-12-23' };
  const x = vehicleRuleLetter(o);
  assert.match(x, /has decided that my vehicle is a commercial vehicle\. I believe that is a mistake/);
  assert.match(x, /What shows it: the title says passenger/);
  assert.match(x, /name what a person sees on mine[\s\S]*what change would settle it[\s\S]*stay parked in the resident overnight stalls, with no fine and no tow/);
  assert.match(x, /§5915/);
  assert.doesNotMatch(x, /their job requires|undefined|\.\./);
  assert.doesNotMatch(vehicleRuleLetter({ ...o, ruled: false }), /§|look at it again/);
  assert.doesNotMatch(vehicleRuleLetter({ ...o, state: 'Texas', calledAs: 'an RV' }), /§|commercial/);
  assert.match(vehicleRuleLetter({ kind: 'rv', tolerated: 'ten years', today: '2026-12-23' }), /let a vehicle like mine stay/);
  assert.match(vehicleRuleLetter({ kind: 'work', tolerated: 'ten years', today: '2026-12-23' }), /the one vehicle their job requires/);
}

// 枝子压在路上（1xkf3px）：要一个量得出来的高度，不说危及自己家，也不当场指挥工人。
{
  const what = 'Branches hang low over the road and hide a street sign';
  const r = treeHazardLetter({ where: 'road', what, hoaName: 'Oak HOA', name: 'Sam Lee', today: '2026-12-23' });
  assert.match(r, /ask the local fire department what its trucks need[\s\S]*measured when it is done/);
  assert.doesNotMatch(r, /hazard to my home|insurer|fire code|\[|—|FretGone/);
  const f = treeRoadFireLetter({ what, name: 'Sam Lee', hoaName: 'Oak HOA' });
  assert.match(f, /What clear height and width do your trucks/);
  assert.doesNotMatch(f, /\[|—|FretGone|violat/);
}
