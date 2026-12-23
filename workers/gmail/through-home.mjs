/* 要修的东西在我家，活却只能从别人家里干（2026-12-23，r/HOA 1l88w3y：加州公寓，楼上出租屋的烘干机排气管堵了，热气倒灌进楼下。
   两拨修理工都说要从楼上屋里清，协会回一句“你可以问问他要不要一起清”，可他连楼上业主是谁都不知道）。
   协会手里有的、他没有的：楼上业主的联系方式，和按章程、州法让业主开门的办法。所以信里请协会去约，不让他自己去敲门。
   董事会最省事的走法是把一张现成的通知转发出去，所以通知直接附在信后面。
   这一段管子归谁、谁出钱，要看它是不是两户共用、章程怎么写，我们不替他断定：请修理工当场写明，再请协会给一句话。
   进门权和公用部分归协会修的条文在 unit-access.mjs（56 个辖区查过），只有公寓才引。
   烘干机排气管：毛絮堵了会着火，所以到期的后果是请消防部门来看，不引法条。每年整栋一起清一次，是不让这件事明年再来一遍的办法。 */
import { human } from './dates.mjs';
import { addDays, fineToday } from './fine-dispute.mjs';
import { boardAccessLine, commonRepairLine } from './unit-access.mjs';

const t = (/** @type {string} */ x) => String(x || '').trim().replace(/\s+/g, ' ').replace(/[.\s]+$/, '');
export const NOTICE_DAYS = 7;
/** 烘干机排气管。 */
export const isDryerVent = (/** @type {string} */ x) => /\bdryers?\b[^.\n]{0,40}\b(vents?|ducts?|lines?|exhaust|lint)\b|\b(vents?|ducts?|lint)\b[^.\n]{0,40}\bdryers?\b/i.test(x);

/** 信里说的：我家上面那套。 */
export const otherHome = (/** @type {string} */ x) => {
  const u = t(x).replace(/^(in|inside|from|from inside|through)\s+/i, '');
  if (/\d|\b(unit|apt|apartment|condo|suite) [a-z]\b/i.test(u)) return u;
  if (/upstairs|above/i.test(u)) return 'the home above mine';
  if (/downstairs|below/i.test(u)) return 'the home below mine';
  if (/next.?door|next to|beside|adjoining|adjacent/i.test(u)) return 'the home next to mine';
  if (/^(their|his|her|the (other|neighbou?r'?s?)|(my |a )?neighbou?r'?s?)\b/i.test(u)) return 'a neighboring home';
  return u.replace(/^(The|My|Our|A)\b/, (m) => m.toLowerCase());
};
/** 通知是协会发给那一户的，“我家”要换成“楼下那户”。 */
const toOwner = (/** @type {string} */ x) => {
  const u = otherHome(x);
  return /mine$|^a neighboring home$/.test(u) ? 'your home' : u;
};
const mineSeenFrom = (/** @type {string} */ x, /** @type {string} */ home) => {
  const u = otherHome(x);
  const side = /above mine$/.test(u) ? 'the home below yours' : /below mine$/.test(u) ? 'the home above yours' : /next to mine$/.test(u) ? 'the home next to yours' : 'a neighboring home';
  return t(home) && /\d/.test(home) && t(home).length < 20 ? `${side} (${t(home)})` : side;
};

/**
 * 接在“请”后面的几条，编号由维修信给。
 * @param {{ through?: string, visit?: string, state?: string, condo?: boolean, problem?: string, where?: string }} p
 */
export function throughAsks({ through = '', visit = '', state = '', condo = false, problem = '', where = '' }) {
  if (!t(through)) return [];
  const vent = isDryerVent(`${problem} ${where}`);
  const entry = condo ? boardAccessLine(state) : '';
  const common = condo ? commonRepairLine(state) : '';
  return [
    `This work has to be done from inside ${otherHome(through)}. I cannot enter that home or require its owner to do anything. The association can write to every owner. Please contact that owner now, agree on a time, and copy me. A notice you can forward is at the end of this letter.${entry ? ` ${entry}` : ''}`,
    `Have ${vent ? 'the whole line cleaned in one visit, up to where it leaves the building' : 'the whole repair done in one visit'}${t(visit) ? `. A technician is already coming to my home (${t(visit)}), so the same visit could do both homes` : ''}. Ask the technician to write down whether the two homes share this ${vent ? 'line' : 'part'}, and then tell me whether the association treats it as common area and who pays.${common ? ` ${common}` : ''}`,
    ...(vent ? ['Put every dryer vent in the building on one yearly cleaning, and keep the invoice. Lint in a blocked dryer vent can catch fire, and no owner can see or clean another home\'s part of it.'] : []),
  ];
}

/**
 * 附在信后面、协会可以直接转发给那一户业主的通知。不说他有错，不说费用归他。
 * @param {{ through?: string, visit?: string, problem?: string, where?: string, home?: string, hoaName?: string, urgent?: boolean, today?: string }} p
 */
export function throughNotice({ through = '', visit = '', problem = '', where = '', home = '', hoaName = '', urgent = false, today = fineToday() }) {
  if (!t(through)) return [];
  const vent = isDryerVent(`${problem} ${where}`);
  const due = human(addDays(today, urgent ? 1 : NOTICE_DAYS));
  const to = toOwner(through);
  return [
    '',
    '----------',
    'Notice the association can forward to that owner:',
    '',
    to === 'your home' ? 'To the owner,' : `To the owner of ${to},`,
    '',
    vent
      ? `The dryer vent line that serves your home needs to be cleaned from inside your home. It appears to be blocked and is blowing back into ${mineSeenFrom(through, home)}. A blocked dryer vent is a fire risk for both homes.`
      : `A repair for ${mineSeenFrom(through, home)} can only be done from inside your home.`,
    '',
    `Please reply by ${due}:`,
    `1. ${t(visit) ? `A technician is already coming to the other home (${t(visit)}). Can the same visit include yours? If not, give us two other times.` : 'Give us two times in the next week when a technician can come in.'}`,
    '2. Tell us who will open the door. If you rent the home out, please tell your tenants ahead of time, as your lease and state law require.',
    ...(vent ? ['3. If the vent was cleaned in the past year, send us the invoice. Until it is cleaned, please do not run the dryer.'] : []),
    '',
    'Letting the technician in does not decide who pays.',
    '',
    hoaName ? `Board of Directors, ${t(hoaName)}` : 'The Board of Directors',
  ];
}

/** 他说活要从别人家里干：代码认出是哪一家，AI 没填时补上；也决定要不要把维修信放进车里最前面。 */
const INSIDE = /\b(access|get (in|into)|go (in|into)|enter|from (inside|within|upstairs|the unit|their|his|her)|inside|through) \b/i;
const WORK = /\b(clean(ed|ing)?|clear(ed|ing)?|repair(ed|s|ing)?|fix(ed|ing)?|unclog\w*|snake\w*|service[ds]?|replace[ds]?|work|line|vents?)\b/i;
const WHOSE = /\b(upstairs|downstairs|above|below|next[- ]door|neighbou?r'?s?)\b/i;
/** 是我不让人进、协会要进我家，或水从邻居家来（那有专门的一页），都不算。 */
const NOT_THIS = /\b(let|letting|allow) (them|him|her|the (hoa|board|plumber)) (in|into|enter)|\b(leak\w*|water (is |was )?(coming|dripping|pouring)|flood\w*)\b/i;
export function throughSaid(/** @type {string} */ said) {
  if (NOT_THIS.test(said)) return '';
  const hit = String(said).split(/(?<=[.!?])\s+|\n+/).find((s) => WHOSE.test(s) && INSIDE.test(s) && WORK.test(s) && /\b(need\w*|ha(s|ve|d) to|must|only|can'?t|cannot|don'?t have access)\b/i.test(s));
  if (!hit) return '';
  return /\b(downstairs|below)\b/i.test(hit) && !/\b(upstairs|above)\b/i.test(hit) ? 'the home below mine' : /\b(upstairs|above)\b/i.test(hit) ? 'the home above mine' : 'the home next to mine';
}
