// 三个功能的信（2026-12-18，车轮先碾后做，露娜各碾 600 帖；括号里是“办成 / 其中原来没人管”）：
//   宠物规则纠纷（90 / 51）；旗帜、标牌、节日装饰被禁（69 / 45）；公共地或邻居的树威胁我家（35 / 26）。
// 都是业主写给董事会和物业。只引一条读过原文的联邦法：Freedom to Display the American Flag Act of 2005
//   （Pub. L. 109-243，4 U.S.C. §5 note，2026-12-18 读自 govinfo.gov）：公寓、合作公寓、住宅不动产管理协会不得制定或执行
//   限制或阻止成员在自己拥有或专用的住宅物业上悬挂美国国旗的政策；但不排除为保护协会重大利益所必需的、关于时间地点方式的合理限制（§4）。
//   只在选了“美国国旗”时带上，而且把 §4 的限制一起写出，不替业主下结论。其余不引法条。信不留 [方括号]，没填的整句省掉。
import { addDays, fineToday } from './fine-dispute.mjs';
import { human } from './dates.mjs';

export const HOME_RULES_DAYS = 14;
const sentence = (s) => { const t = String(s ?? '').trim().replace(/\s+/g, ' '); return t ? (/[.!?]$/.test(t) ? t : `${t}.`) : ''; };
const t = (x) => String(x ?? '').trim().replace(/[.\s]+$/, '');
const head = (hoaName) => (hoaName ? `To the Board of Directors and the manager, ${hoaName}` : 'To the Board of Directors and the manager');
const sign = (name, home) => ([name, home].filter(Boolean).length ? ['', ...[name, home].filter(Boolean)] : []);

export const PET_ISSUES = {
  limit: 'A breed, size or number limit',
  complaint: 'A complaint about my pet (barking, leash, waste)',
  remove: 'I was told to remove my pet',
  fee: 'A pet fee or registration demand',
};
const PET_OPEN = {
  limit: "I am writing about the association's limit on pets as it is being applied to my household.",
  complaint: 'I am writing about a complaint the association has raised about my pet.',
  remove: "I am writing about the association's demand that I remove my pet.",
  fee: "I am writing about the pet fee or registration the association is asking of me.",
};
export function petRuleLetter({ issue = '', pet = '', since = '', offer = '', hoaName = '', name = '', home = '', today = fineToday() }) {
  const due = addDays(today, HOME_RULES_DAYS);
  return [
    head(hoaName), '',
    PET_OPEN[/** @type {keyof typeof PET_OPEN} */ (issue)] ?? 'I am writing about the association\'s pet rules as they are being applied to me.',
    ...(t(pet) ? [`My pet: ${t(pet)}${t(since) ? `, living here since ${t(since)}` : ''}.`] : t(since) ? [`My pet has lived here since ${t(since)}.`] : []),
    '',
    `Please send me, by ${due}:`,
    '1. The exact pet rule the association relies on: the document, the section, its wording, and the date it was adopted.',
    `2. ${issue === 'complaint' || issue === 'remove' ? 'The complaint and the evidence: what was reported, on what dates, and whether by a board member, the manager or another resident.' : 'How the rule has been applied to other households with pets in the last 12 months.'}`,
    '3. Whether pets already living here when the rule was adopted are allowed to stay, and where that is written.',
    '4. What happens next under the association\'s enforcement policy, including any hearing before a fine or removal.',
    ...(sentence(offer) ? ['', `What I propose: ${sentence(offer)}`] : []),
    '',
    'Until I have this, please do not fine me or require the animal to be removed. Please reply to this email.',
    ...sign(name, home),
  ].join('\n');
}

export const DISPLAY_ITEMS = {
  usflag: 'The flag of the United States',
  flag: 'Another flag',
  political: 'A political or campaign sign',
  sale: 'A for-sale or for-rent sign',
  holiday: 'Holiday or seasonal decorations',
  religious: 'A religious item',
  other: 'Something else',
};
const ITEM = { usflag: 'the flag of the United States', flag: 'a flag', political: 'a political sign', sale: 'a for-sale or for-rent sign', holiday: 'holiday decorations', religious: 'a religious item', other: 'a display' };
export const FLAG_FEDERAL =
  'Under the Freedom to Display the American Flag Act of 2005 (Pub. L. 109-243, 4 U.S.C. §5 note), section 3, a condominium association, cooperative association or residential real estate management association may not adopt or enforce any policy that would restrict or prevent a member from displaying the flag of the United States on residential property within the association in which the member has a separate ownership interest or a right to exclusive possession or use. Section 4 leaves in place any reasonable restriction on the time, place or manner of display that is necessary to protect a substantial interest of the association. If the association relies on such a restriction, please tell me which one.';
export function displayLetter({ item = '', where = '', duration = '', told = '', hoaName = '', name = '', home = '', today = fineToday() }) {
  const due = addDays(today, HOME_RULES_DAYS);
  const what = ITEM[/** @type {keyof typeof ITEM} */ (item)] ?? ITEM.other;
  return [
    head(hoaName), '',
    `I am writing about ${what}${t(where) ? ` ${/^(on|in|at|by|near|from)\b/i.test(t(where)) ? '' : 'at '}${t(where)}` : ' at my home'}.`,
    ...(sentence(told) ? [`What I was told: ${sentence(told)}`] : []),
    ...(t(duration) ? [`I ask to keep it ${/^(until|through|from|for|during|all|year)/i.test(t(duration)) ? '' : 'for '}${t(duration)}.`] : []),
    ...(item === 'usflag' ? ['', FLAG_FEDERAL] : []),
    '',
    `Please send me, by ${due}:`,
    '1. The exact rule the association relies on: the document, the section, its wording, and the date it was adopted.',
    '2. What size, place and period of display the rule does allow.',
    '3. How the rule has been applied to other homes with similar displays in the last 12 months.',
    '',
    `If I do not have the rule in writing by ${human(due)}, I will tell the other owners that the association could not show me the rule it relies on, and raise it at the next meeting.`,
    '',
    'Until I have this, please do not fine me or remove anything. Please reply to this email.',
    ...sign(name, home),
  ].join('\n');
}

export const TREE_WHERE = { common: 'On the common area', neighbor: "On a neighbor's lot", unsure: 'I am not sure whose land it is on' };
export function treeHazardLetter({ where = '', what = '', damage = '', hoaName = '', name = '', home = '', today = fineToday() }) {
  const due = addDays(today, HOME_RULES_DAYS);
  const place = where === 'neighbor' ? "on a neighboring lot" : where === 'unsure' ? 'next to my home' : 'on the common area';
  return [
    head(hoaName), '',
    `I am putting the association on written notice of a tree ${place} that I believe is a hazard to my home.`,
    ...(sentence(what) ? [`What I see: ${sentence(what)}`] : []),
    ...(sentence(damage) ? [`Damage so far: ${sentence(damage)}`] : []),
    '',
    `Please, by ${due}:`,
    '1. Have a qualified arborist or tree service inspect it, and send me the date and the result.',
    `2. Tell me in writing who is responsible for this tree${where === 'neighbor' ? ', and whether the association will require the owner to deal with it' : ''}.`,
    '3. Tell me what will be done and when: trimming, removal or another fix.',
    '4. Keep this letter in the association\'s records as notice of the condition.',
    '',
    `If the tree causes damage after today, I will send this letter and my photos to my home insurer and claim the cost from whoever is responsible. Without a written answer by ${human(due)}, I will send it to the other owners, since a falling tree can hurt anyone.`,
    '',
    'I am keeping dated photos. Please reply to this email.',
    ...sign(name, home),
  ].join('\n');
}

// 车辆规则（2026-12-18，车轮先碾后做，露娜碾 600 帖：办成 72 / 其中 50 个原来没人管）：工作卡车、商用车、房车、船、拖车、不能开的车停在自己家。
// 公共街道上的停车禁令另有“街边停车”功能，被拖走另有“拖车”功能。不引法条。
export const VEHICLE_KINDS = {
  work: 'A work truck or commercial vehicle',
  rv: 'An RV or camper',
  boat: 'A boat or trailer',
  inoperable: 'A car that does not run or is unregistered',
  other: 'Another vehicle',
};
const VEH = { work: 'my work vehicle', rv: 'my RV', boat: 'my boat or trailer', inoperable: 'a vehicle of mine that the association calls inoperable', other: 'my vehicle' };
export function vehicleRuleLetter({ kind = '', vehicle = '', where = '', why = '', offer = '', hoaName = '', name = '', home = '', today = fineToday() }) {
  const due = addDays(today, HOME_RULES_DAYS);
  return [
    head(hoaName), '',
    `I am writing about the association's objection to ${VEH[/** @type {keyof typeof VEH} */ (kind)] ?? VEH.other}${t(where) ? `, parked ${/^(in|on|at|by|next|behind|beside)\b/i.test(t(where)) ? '' : 'at '}${t(where)}` : ''}.`,
    ...(t(vehicle) ? [`The vehicle: ${t(vehicle)}.`] : []),
    ...(sentence(why) ? [`Why I park it here: ${sentence(why)}`] : []),
    '',
    `Please send me, by ${due}:`,
    '1. The exact vehicle rule the association relies on: the document, the section, its wording, and the date it was adopted.',
    '2. How the rule defines this type of vehicle (weight, length, signage, registration or other test), and which part my vehicle is said to meet.',
    '3. How the rule has been applied to similar vehicles at other homes in the last 12 months.',
    '4. Whether the rule allows screening, a time limit, a permit or another way for the vehicle to stay.',
    ...(sentence(offer) ? ['', `What I propose: ${sentence(offer)}`] : []),
    '',
    `If I do not have the rule in writing by ${human(due)}, I will tell the other owners that the association could not show me the rule it relies on, and raise it at the next meeting.`,
    '',
    'Until I have this, please do not fine me or have the vehicle towed. Please reply to this email.',
    ...sign(name, home),
  ].join('\n');
}
