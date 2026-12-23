// 三个围绕“地和位置”的小功能（2026-12-18，车轮先碾后做，露娜各碾 600 帖）：
//   邻居占用公共地或我的地（办成 37，其中 28 个没人管）；我的固定车位被占或被收回（24 / 21）；公共地或隔壁的水流到我家（23 / 16）。
// 都是业主写给董事会：出示依据的文件（分区图、测量图、分配车位的文件），请董事会书面确认归属和它批没批、去看一眼、限期处理。
// 不引任何法条，不下“越界”“违法”的结论；信不留 [方括号]，没填的整句省掉。
import { BLAME_ASK } from './repair.mjs';
import { addDays, fineToday } from './fine-dispute.mjs';
import { human } from './dates.mjs';

export const PROPERTY_DAYS = 14;
const sentence = (s) => { const t = String(s ?? '').trim().replace(/\s+/g, ' '); return t ? (/[.!?]$/.test(t) ? t : `${t}.`) : ''; };
const t = (x) => String(x ?? '').trim().replace(/[.\s]+$/, '');
const head = (hoaName) => (hoaName ? `To the Board of Directors and the manager, ${hoaName}` : 'To the Board of Directors and the manager');
const sign = (name, home) => ([name, home].filter(Boolean).length ? ['', ...[name, home].filter(Boolean)] : []);

export const ENCROACH_ON = { common: 'On the common area', mine: 'On my property', path: 'Blocking a shared path or easement', byHoa: 'The association put it on my property', ours: 'I am on the board, and we put it on an owner\'s lot' };

// 协会自己的东西放在业主地上（2026-12-23 读帖 r/HOA 10vqgx4，佐治亚：为了让车慢下来立了六块牌子，一块在业主地界里，他不愿意；
// 董事会想靠“水电管线地役权”留着，线上的 AI 还说董事会表决一次也行）。董事会表决不能替业主把他的地给出去。
// 留得住只有三种凭据：登记过的、写明这种东西的地役权；路权范围；这位业主自己签的同意。都没有就挪开并把地恢复原样。
// 他和董事会另有过节（狗咬人、修围栏）的，信里一个字不提，免得牌子变成报复。哪种凭据管用是请对方出示文件来定，不引法条。
const itemOf = (what) => { const s = t(what).replace(/\s+/g, ' '); return !s ? 'something' : /^(a|an|the|our|one|two|three|\d+)\b/i.test(s) ? s.replace(/^[A-Z](?=[a-z]*\b)/, (c) => c.toLowerCase()) : `${/^[aeiou]/i.test(s) ? 'an' : 'a'} ${s}`; };
function byHoaLetter({ what, proof, hoaName, name, home, today }) {
  const due = human(addDays(today, PROPERTY_DAYS));
  return [
    head(hoaName), '',
    `The association has placed ${itemOf(what)} on my property. I did not agree to that in writing.`,
    ...(sentence(proof) ? [`What I am relying on: ${sentence(proof)}`] : []),
    '',
    `Please, by ${due}, do one of these:`,
    '1. Send me the recorded easement, plat or right-of-way that lets the association keep this kind of item at this spot, and mark the passage. A board vote or minutes would not show that.',
    '2. If there is none, move it to common property and put the ground back as it was.',
    '3. If you would like it to stay, send me a short written agreement to consider: the exact spot, who maintains it and pays for any damage, and that it comes out within 30 days if I ask.',
    '',
    'Until this is settled, please do not add anything else on my lot. I will not move or damage it myself.',
    '',
    'Please reply to this email.',
    ...sign(name, home),
  ].join('\n');
}
function askOwnerLetter({ what, who, proof, hoaName, name, home, today }) {
  const due = human(addDays(today, PROPERTY_DAYS));
  const owner = t(who);
  return [
    `To ${owner || 'the owner'}`, '',
    `The association placed ${itemOf(what)} that appears to stand on your lot. We should have asked you first.`,
    ...(sentence(proof) ? [`What we are relying on for the location: ${sentence(proof)}`] : []),
    '',
    `It is your choice. Please tell us by ${due}:`,
    '1. It may stay. If so, please sign below.',
    '2. It may stay at another spot on your lot. Tell us where.',
    '3. Please move it. We will take it off your lot within 14 days and put the ground back as it was.',
    '',
    'If we do not hear from you, we will move it. Your answer has no effect on any other matter between you and the association.',
    '',
    'If you agree that it may stay:',
    'I allow the association to keep the item described above at its present spot on my lot. The association maintains it and pays for any damage it causes. I can end this permission at any time in writing, and the association will then remove it within 30 days and restore the ground. This gives the association no other right over my lot.',
    'Name: ____________________  Address: ____________________',
    'Signature: ____________________  Date: ____________________',
    '',
    'Please reply to this email.',
    ...sign(name, t(home)),
    ...(t(hoaName) ? [...(t(name) || t(home) ? [] : ['']), `For the Board of Directors, ${t(hoaName)}`] : []),
  ].join('\n');
}

export function encroachmentLetter({ on = '', what = '', who = '', proof = '', hoaName = '', name = '', home = '', today = fineToday() }) {
  if (on === 'byHoa') return byHoaLetter({ what, proof, hoaName, name, home, today });
  if (on === 'ours') return askOwnerLetter({ what, who, proof, hoaName, name, home, today });
  const due = addDays(today, PROPERTY_DAYS);
  const where = on === 'mine' ? 'onto my property' : on === 'path' ? 'across a shared path or easement' : 'onto the common area';
  return [
    head(hoaName), '',
    `I am writing about something that appears to extend ${where}${t(who) ? `, placed by ${t(who)}` : ''}.`,
    ...(sentence(what) ? [`What it is: ${sentence(what)}`] : []),
    ...(sentence(proof) ? [`What I am relying on: ${sentence(proof)}`] : []),
    '',
    `Please, by ${due}:`,
    '1. Tell me in writing whether the association approved this, and send me the approval if it did.',
    `2. Confirm where the boundary is, with the plat or survey the association relies on${on === 'mine' ? '' : ', and whether this is on common property'}.`,
    '3. Have someone look at it on site and tell me what the association will do.',
    ...(on === 'mine' ? [] : ['4. Tell me whether the owner has been given any right to use that land, and on what terms.']),
    '',
    'I am not asking the board to take sides, only to say where the line is and what it has allowed. Please reply to this email.',
    ...sign(name, home),
  ].join('\n');
}

export const SPOT_PROBLEMS = { taken: 'Someone keeps parking in my space', reassigned: 'The HOA reassigned or removed my space', charged: 'The HOA now charges me for my space' };
export function parkingSpaceLetter({ problem = '', space = '', basis = '', details = '', hoaName = '', name = '', home = '', today = fineToday() }) {
  const due = addDays(today, PROPERTY_DAYS);
  const sp = t(space) ? `parking space ${t(space)}` : 'my parking space';
  const open = problem === 'reassigned' ? `I am writing because the association has reassigned or taken away ${sp}.` : problem === 'charged' ? `I am writing because the association has started charging me for ${sp}.` : `I am writing because another vehicle keeps parking in ${sp}.`;
  return [
    head(hoaName), '',
    open,
    ...(sentence(basis) ? [`How the space is mine: ${sentence(basis)}`] : []),
    ...(sentence(details) ? [sentence(details)] : []),
    '',
    `Please, by ${due}:`,
    '1. Confirm in writing which space is assigned to my home, and send me the document that assigns it.',
    ...(problem === 'reassigned' || problem === 'charged'
      ? ['2. Send me the provision and the board decision, with its date, that allow this change.', '3. Leave the space as it was until I have these.']
      : ['2. Mark the space, and tell me what the association will do about the vehicle using it.', '3. Tell me whom to contact when it happens again, and whether I may have the vehicle towed under the association\'s rules.']),
    '',
    `If nothing has changed and I have no written answer by ${human(due)}, I will send this letter and my dated record to the other owners and ask for it on the agenda of the next meeting.`,
    '',
    'Please reply to this email.',
    ...sign(name, home),
  ].join('\n');
}

export const WATER_FROM = { common: 'The common area', neighbor: 'A neighboring lot', unsure: 'I am not sure' };
// “For three years” 前面不能再加 since（2026-12-19 实跑）。
const sinceWhen = (x) => (/^(for|since|over|about|almost|nearly|more than|several|many|\d+ (years?|months?|weeks?))\b/i.test(x) ? `${/^(for|since)\b/i.test(x) ? '' : 'for '}${x[0].toLowerCase()}${x.slice(1)}` : `since ${x}`);
export function drainageLetter({ from = '', what = '', since = '', damage = '', passedTo = '', hoaName = '', name = '', home = '', today = fineToday() }) {
  const due = addDays(today, PROPERTY_DAYS);
  const src = from === 'neighbor' ? 'a neighboring lot' : from === 'unsure' ? 'land next to mine' : 'the common area';
  return [
    head(hoaName), '',
    `I am writing because water from ${src} is running onto my property${t(since) ? `, ${sinceWhen(t(since))}` : ''}.`,
    ...(sentence(what) ? [`What happens: ${sentence(what)}`] : []),
    ...(sentence(damage) ? [`Damage so far: ${sentence(damage)}`] : []),
    '',
    `Please, by ${due}:`,
    '1. Have someone inspect it on site, and tell me the date.',
    '2. Tell me in writing who is responsible for the drainage, grading or irrigation there, with the provision or plan the association relies on.',
    `3. Tell me what will be done and when${from === 'neighbor' ? ', including whether the association will require the owner to correct it' : ''}.`,
    '4. Keep this letter in the association\'s records as notice of the problem.',
    ...(t(passedTo) ? [BLAME_ASK(t(passedTo))(5)] : []),
    // 水是不是洒水造成的，谁也没量过：关两周就知道，对两边都公平（2026-12-23 霉菌帖，协会说是她自己洗澡潮）。
    ...(from !== 'neighbor' && /sprinkler|irrigat/i.test(`${what} ${damage}`) ? [`${t(passedTo) ? 6 : 5}. If the association believes the irrigation is not the cause, turn it off in that area for 14 days, so we can both see whether anything changes.`] : []),
    '',
    '',
    `If water or damage keeps coming after today, I will send this letter and my photos to my home insurer and claim the cost from whoever is responsible. Without a written answer by ${human(due)}, I will send it to the other owners and ask for it on the agenda of the next meeting.`,
    'I am keeping dated photos. Please reply to this email.',
    ...sign(name, home),
  ].join('\n');
}
