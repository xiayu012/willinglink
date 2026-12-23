/* 两家连着的屋顶，一家想换，另一家不换（2026-12-23，r/HOA 1y0n9bc：伊利诺伊双拼屋，隔壁老屋主不肯换，去世后房子进了信托，一群继承人在吵；
 * 协会会长在会上承认没有权力强制，会议纪要却没写。同类：俄勒冈 1tk7803 隔壁答应过又反悔；没有协会的联排 1vrt0el、99ec1b）。
 * 业主想问的是“能不能我全换了再叫他付钱”。没有书面同意就动别人家的屋顶，钱多半要不回来，还可能惹上官司，所以信里不走这条路。
 * 真正卡住的是接缝：只要接缝怎么做、谁来修说定了，自己那半边随时可以换。所以给隔壁三个选择，最轻的一个只是让工人把接缝做好，隔壁不用出钱。
 * 站在隔壁那边想：他们也要卖房，旧屋顶和漏水的接缝一样卖不出价。屋主去世了，先要问清谁能签字。
 * 协会那封只要两样：批准我这半边（隔壁换不换都批），和书面说清有没有权力管。说没有也有用：写下来，卖房时有据可查。
 * 共用墙和屋顶谁出钱看各小区的声明书，州法多半不管，这里不引法条。 */
import { human } from './dates.mjs';
import { addDays, fineToday } from './fine-dispute.mjs';

export const ROOF_DAYS = 14;
const t = (/** @type {unknown} */ x) => String(x ?? '').trim().replace(/\s+/g, ' ').replace(/[.;,\s]+$/, '');
const cap = (/** @type {string} */ x) => (x ? x[0].toUpperCase() + x.slice(1) : '');
const foot = (/** @type {string[]} */ ...who) => (who.some(Boolean) ? ['', ...who.filter(Boolean)] : []);

/** @typedef {{ found?: string, estate?: boolean, theirs?: string, tried?: string, planned?: string, said?: string, hoaName?: string, name?: string, home?: string, today?: string }} Roof */

/** 给隔壁，或替那套房子做主的人。 @param {Roof} p */
export function roofNeighborLetter({ found = '', estate = false, theirs = '', planned = '', name = '', home = '', today = fineToday() }) {
  const place = t(theirs) || 'the home attached to mine';
  return [
    estate ? `To the trustee, executor or whoever is handling ${place}` : 'Hello,',
    '',
    `${estate ? 'I am sorry for your loss. I own' : 'I own'} the home next door${t(home) ? `, ${t(home)}` : ''}. Our roofs meet, and I would like to settle one practical matter with you: replacing the old roof and sealing the joint between the two homes.`,
    ...(t(found) ? ['', `What was found: ${cap(t(found))}. I can send you the report and photos.`] : []),
    '',
    'Water that gets in at the joint can reach both homes, and an old roof lowers the price of either one when it is sold. Please choose one of these:',
    '',
    'A. Together. One roofer replaces both sides in one visit. We each sign our own contract and pay for our own side. We split the joint in half.',
    `B. My side now, yours later. I replace my side${t(planned) ? ` ${/^(in|on|by|before|after|this|next)\b/i.test(t(planned)) ? '' : 'around '}${t(planned)}` : ''}. The roofer ties the joint into your roof and photographs it. When you replace yours, your roofer ties into mine the same way.`,
    'C. Only the joint. You pay nothing now. You allow the roofer onto the edge of your roof for the time it takes to seal the joint.',
    '',
    'For A, B or C, please agree in one reply that:',
    '- My roofer may work on the first few feet of your side, on a day you are told of in advance, and will repair anything it damages.',
    '- Each of us keeps up our own side. We share the cost of later repairs to the joint, unless one of us caused the damage.',
    '- We each keep the photos and the roofer\'s warranty, and pass them on if we sell.',
    '',
    estate
      ? `Please reply by ${human(addDays(today, ROOF_DAYS))} with your choice, and tell me who has authority to sign for the property. If a listing agent or lawyer is handling it, please forward this to them.`
      : `Please reply by ${human(addDays(today, ROOF_DAYS))} with your choice, or tell me what would make this work for you. If cost is the difficulty, C costs you nothing.`,
    '',
    'I will not have work done on your side without your written permission.',
    ...foot(t(name), t(home)),
  ].join('\n');
}

/** 给董事会：批准我这半边，并书面说清协会能不能管另一半。 @param {Roof} p */
export function roofBoardLetter({ found = '', tried = '', planned = '', said = '', hoaName = '', name = '', home = '', today = fineToday() }) {
  return [
    `To the Board of Directors${t(hoaName) ? `, ${t(hoaName)}` : ''}`,
    '',
    `My home${t(home) ? ` at ${t(home)}` : ''} shares a roofline with the home attached to it. The old roof needs to be replaced, and the joint between the two homes has to be sealed.${t(planned) ? ` I would like to replace my side ${/^(in|on|by|before|after|this|next)\b/i.test(t(planned)) ? '' : 'around '}${t(planned)}.` : ''}`,
    ...(t(found) ? [`What was found: ${cap(t(found))}.`] : []),
    ...(t(tried) ? [`What has been tried with the other owner: ${cap(t(tried))}.`] : []),
    '',
    `Please answer in writing by ${human(addDays(today, ROOF_DAYS))}:`,
    '1. Which section of our recorded documents covers a shared roof or wall, who maintains each part, and what happens when one owner does not.',
    `2. Whether the association can require the other owner to repair or replace that roof, or do the work and bill that owner.${t(said) ? ` I was told: "${t(said).replace(/^["“”']+|["“”']+$/g, '')}." Please confirm that in writing, with the section it is based on.` : ' If the board believes it has no such power, please say so in writing, with the section it relies on.'}`,
    '3. Approval to replace my side now, whether or not the other side is done, and the shingle type and color you want so that both sides can match later.',
    '',
    'Please put this letter and the board\'s answer on the agenda of the next meeting and attach them to the minutes. When this home is sold, a buyer will ask who is responsible for the roof, and a written answer protects the association too.',
    '',
    'I have written to the other owner with three ways to settle this between us. If they choose one, all I need from the board is number 3.',
    ...foot(t(name), t(home)),
  ].join('\n');
}

/** 说的是两家连着的屋顶，隔壁不肯换或找不到人。 */
export const sharedRoof = (/** @type {string} */ said) => /\broof/i.test(said)
  && /\b(duplex|twin ?homes?|party wall|attached (?:home|house|unit|townho|neighbou?r|owner)|townho(?:me|use)s?|row ?(?:home|house)s?|shared? (?:a |the )?roof|roof ?line)\b/i.test(said)
  && /\b(neighbou?r|next door|other (?:owner|side|half|unit)|attached (?:owner|unit|home))\b/i.test(said)
  && /\b(refus\w*|won'?t|will not|not willing|no longer willing|unwilling|uncooperative|not (?:been )?(?:as )?cooperat\w*|did(?:n'?t| not) want|never (?:repl|answer)\w*|passed away|died|estate|trust|heirs)\b/i.test(said.replace(/\u2019/g, "'"));
