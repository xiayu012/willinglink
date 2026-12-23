// “有人没办出租许可就把房子租出去”（2026-12-23，r/HOA 12ektno：全市暂停新的出租，联排小区里仍不断有房子转成出租，
// 小区规则要求协会留存租约和出租许可的副本，物业说去找董事会，董事会不开会；另有 1hhskoa：过半房东没有许可，董事自己也是房东）。
// 发许可、查许可的是市或县，不是协会。所以第一封写给发许可的部门，它一查就知道有没有；第二封才是请协会照自己的规则收齐副本。
// 事情算完的样子：每一户出租的房子，要么市里确认有许可、协会存着副本，要么房东在补办或停租。
// 对房东和租客公平：信里只说“看起来在出租”和看到了什么，请部门去查；已经有许可的不用再做什么；租客没有错，信里写明不是冲着他们。
// 不要求协会把租约或租客姓名给邻居看，只要户数。不引州法：出租许可是市、县各自的规定，条文由用户自己说。
import { human } from './dates.mjs';
import { addDays, fineToday } from './fine-dispute.mjs';

export const LICENSE_DAYS = 30;
export const LICENSE_SIDES = { owner: 'I am an owner or resident', board: 'I am on the board or manage the community' };

const t = (/** @type {unknown} */ x) => String(x ?? '').trim().replace(/\s+/g, ' ').replace(/[.;,\s]+$/, '');
const sentence = (/** @type {unknown} */ x) => { const s = t(x); return s ? (/[!?]$/.test(s) ? s : `${s}.`) : ''; };
const items = (/** @type {unknown} */ x) => String(x ?? '').split(/\n+/).map((l) => t(l.replace(/^\s*(?:\d+[.)]\s|[-*•])\s*/, ''))).filter(Boolean).slice(0, 25);
const signed = (/** @type {LicenseFacts} */ a) => { const l = [t(a.name), t(a.home)].filter(Boolean); return l.length ? ['', ...l] : []; };

/** @typedef {{ side?: string, homes?: string, checked?: boolean, city?: string, rule?: string, docs?: string, trouble?: string, directors?: boolean, hoaName?: string, name?: string, home?: string, today?: string }} LicenseFacts */

/** 第一封：给市或县发出租许可的部门。 */
export function licenseReport(/** @type {LicenseFacts} */ a) {
  const list = items(a.homes);
  const many = list.length !== 1;
  const hoa = t(a.hoaName);
  return [
    `To the rental licensing office${t(a.city) ? `, ${t(a.city)}` : ''}`,
    '',
    `${a.side === 'board' ? `I am writing for ${hoa || 'our owners association'}.` : `I live in ${hoa || 'the community where these homes are'}.`} ${many ? 'These homes appear' : 'This home appears'} to be rented${a.checked ? `, and I did not find ${many ? 'them' : 'it'} in the public list of rental licenses` : ''}. Please check whether ${many ? 'each one has' : 'it has'} a current license.`,
    ...(list.length ? ['', ...list.map((x, i) => `${i + 1}. ${sentence(x)}`)] : []),
    ...(t(a.rule) ? ['', `The rule as I understand it: ${sentence(a.rule)} If I have it wrong, please tell me.`] : []),
    ...(t(a.trouble) ? ['', `What it means for the homes around: ${sentence(a.trouble)}`] : []),
    '',
    'Please:',
    `1. Look up ${many ? 'each address' : 'the address'} and tell me whether there is a rental license, and the date it was issued.`,
    '2. Where there is none, contact the owner and tell them what they must do and by when.',
    '3. Give me the report number and the name of the person handling it.',
    '4. Tell me how to report another home, and whether the list of licenses can be searched online.',
    '',
    'A home that is licensed needs nothing more from me. This is about the owner\'s license, not about the people who live there, who may not know.',
    ...signed(a),
  ].join('\n');
}

/** 第二封（业主寄）：请董事会照自己的规则把副本收齐。 */
export function licenseBoardLetter(/** @type {LicenseFacts} */ a) {
  const due = human(addDays(a.today || fineToday(), LICENSE_DAYS));
  return [
    `To the Board of Directors and the manager${t(a.hoaName) ? `, ${t(a.hoaName)}` : ''}`,
    '',
    'I am asking the association to bring its records of rented homes up to date.',
    ...(t(a.docs) ? [`What our documents require: ${sentence(a.docs)}`] : []),
    ...(t(a.rule) ? [`The local rule as I understand it: ${sentence(a.rule)}`] : []),
    ...(t(a.trouble) ? [`What it means for the homes around: ${sentence(a.trouble)}`] : []),
    '',
    `Please, by ${due}:`,
    `1. Write to every owner who rents out a home and ask for ${t(a.docs) ? 'the copies our documents require' : 'a copy of the rental license, if our city or county requires one'}, and for a phone number that is answered in an emergency.`,
    `2. Tell all owners three numbers: how many homes are rented, how many have sent what was asked, and how many have not. Please leave out names and leases; I am not asking to see them.`,
    '3. Send the same written notice to each owner who has not answered, with the same deadline for everyone.',
    `${a.directors ? '4. Some directors rent out homes too. Please include those homes, and have a director who does not rent handle them.\n5' : '4'}. If the manager needs an instruction from the board for this, please give it now, and tell me the date.`,
    '',
    'I am also asking the city or county to check the licenses. If the association collects the copies first, owners who missed a step can fix it before anyone else asks them.',
    '',
    'Please reply to this email.',
    ...signed(a),
  ].join('\n');
}

/** 第二封（董事会寄）：给出租的业主，请他把副本交来；没有许可的先去补办。 */
export function licenseLandlordLetter(/** @type {LicenseFacts} */ a) {
  const due = human(addDays(a.today || fineToday(), LICENSE_DAYS));
  return [
    `To owners who rent out a home${t(a.hoaName) ? ` in ${t(a.hoaName)}` : ''}`,
    '',
    'We are bringing our records of rented homes up to date. Every owner who rents gets this same letter.',
    ...(t(a.docs) ? [`What our documents require: ${sentence(a.docs)}`] : []),
    ...(t(a.rule) ? [`The local rule as we understand it: ${sentence(a.rule)} Please check it with the city or county.`] : []),
    '',
    `Please send us, by ${due}:`,
    `1. ${t(a.docs) ? 'The copies our documents require' : 'A copy of your rental license, if your city or county requires one'}. You may black out the rent and your tenants' personal numbers.`,
    '2. A phone number that is answered day and night if water or fire comes from the home.',
    '3. Your own mailing address and email, so that notices reach you.',
    '',
    'If you do not have a license and need one, tell us and contact the licensing office now. Tell us what it says and the date you applied.',
    'If you no longer rent, just reply "not rented".',
    `If we have no answer by ${due}, we will send a written notice, and the city or county may be asked whether the home is licensed.`,
    ...signed(a),
  ].join('\n');
}
