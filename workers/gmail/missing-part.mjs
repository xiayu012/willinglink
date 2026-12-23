/* 不是坏了，是根本没有（2026-12-23，r/HOA 1lb0uqh：佛州公寓顶楼，客厅热得空调压不住，爬上阁楼才发现客厅上面一片保温棉都没有，别的房间都有；
   图纸把那块拱顶画成公用部分；一年前漏水，协会来修过）。
   网友多半说协会不会管：保养坏了的归协会，加装新的不归。这话有道理，所以信不说“你们该给我装”。
   真正能定输赢的是两件他手里没有的东西：当初的图纸在那里写没写保温棉；一年前那班人拆过没有、装回去没有。
   写了没装、或协会的人拆掉的，是把楼补回原样，该协会出；两样都不是，就请它点头让业主自己出钱装，今年夏天前也能凉下来。
   钱归谁和能不能先装是两件事，分开问，免得为争钱再热一年。
   法条：查记录用 records-request.mjs 已逐州读过的；公用部分归协会修用 unit-access.mjs。佛州 §718.111(12)(a)1 写明图纸是协会要保管的正式记录（2026-12-23 读原文）。
   佛州改动公用部分可能要业主表决（§718.113(2)），那是协会会拿来推的话，所以请它真这么看就指出条文。 */
import { human } from './dates.mjs';
import { recordsLaw } from './records-request.mjs';
import { commonRepairLine } from './unit-access.mjs';

const t = (/** @type {unknown} */ x) => String(x ?? '').trim().replace(/\s+/g, ' ').replace(/[.\s]+$/, '');
const PART = '(?:insulation|fire ?(?:stop\\w*|blocking|barrier)|vapou?r barrier|moisture barrier|flashing|gutters?|downspouts?|hand ?rails?|railings?|weather ?stripping|sound ?proofing)';
const GONE = new RegExp(`\\b(?:no|zero|without|missing|lack(?:s|ing)?(?: of)?|never (?:had|installed|put in)|not (?:have|any|a single)(?: any)?)\\b[^.!?\\n]{0,25}\\b${PART}\\b|\\b${PART}\\b[^.!?\\n]{0,25}\\b(?:is|was|were|are) (?:missing|never (?:installed|there|put in)|not there|gone)\\b`, 'i');
/** 说的是少了一样本该有的东西，不是坏了。 */
export const isMissingPart = (/** @type {string} */ problem) => GONE.test(problem);
const partOf = (/** @type {string} */ problem) => (problem.match(new RegExp(PART, 'i'))?.[0] ?? 'it').toLowerCase();

/** 他说过协会来修过水损之类的活：拿那一句原话，免得最要紧的线索漏掉。 */
export function earlierWorkSaid(/** @type {string} */ said) {
  return t(String(said).split(/(?<=[.!?])\s+|\n+/).find((s) => /\b(repaired|repair it|fixed|did (?:repair|fix)|replaced|patched|came and)\b/i.test(s) && /\b(they|association|hoa|condo board|board|management)\b/i.test(s) && /\b(water|leak\w*|roof|ceiling|damage|storm|attic|drywall)\b/i.test(s)) ?? '').replace(/,? (?:basically |pretty much )?no questions asked/i, '');
}

/**
 * @param {{ problem: string, where?: string, plat?: string, earlier?: string, damage?: string, others?: string, timeline?: string[], firstReported?: string, access?: string, state?: string, condo?: boolean, due: string, name?: string, home?: string, hoaName?: string }} p
 */
export function missingPartLetter({ problem, where = '', plat = '', earlier = '', damage = '', others = '', timeline = [], firstReported = '', access = '', state = '', condo = false, due, name = '', home = '', hoaName = '' }) {
  const part = partOf(problem);
  const it = /s$/.test(part) && !/ss$/.test(part) ? 'them' : 'it';
  const [law, common] = [state ? recordsLaw(state, condo) : '', condo ? commonRepairLine(state) : ''];
  const plans = state === 'Florida' && condo ? ' The same law lists the plans among the official records the association keeps (§718.111(12)(a)1).' : '';
  const by = human(due);
  return [
    hoaName ? `To the Board of Directors, ${t(hoaName)}` : 'To the Board of Directors',
    '',
    `I am writing about something that is missing, not broken. ${t(problem)}.`,
    ...(t(where) ? [`Where: ${t(where)}.`] : []),
    ...(firstReported ? [`First reported: ${t(firstReported)}.`] : []),
    ...(t(damage) ? [`What it causes: ${t(damage)}.`] : []),
    ...(t(plat) ? [`What our documents show: ${t(plat)}.`] : []),
    ...(t(earlier) ? [`Earlier work by the association: ${t(earlier)}. I do not know whether anything was taken out then and not put back.`] : []),
    ...(t(others) ? [`Other homes: ${t(others)}.`] : []),
    ...(timeline.length ? ['', 'Since then:', ...timeline.map((x) => `- ${x}`)] : []),
    '',
    `Please, by ${by}:`,
    ...[
      `Have someone look at the spot with me.${t(access) ? ` I can let them in: ${t(access)}.` : ''} I can also send dated photos.`,
      `Send me the page of the building plans that shows what belongs there${t(earlier) ? ', and the scope of work, photos and invoice for the earlier work' : ''}.${law ? ` I ask for these as an owner's records request under ${law}.${plans}` : ''}`,
      `If the plans call for ${it}, or ${it === 'them' ? 'they were' : 'it was'} taken out during the association's work, have ${it} put in at the association's cost. That restores the building; it is not an upgrade.${common ? ` ${common}` : ''}`,
      `If neither is true, give me written permission to have ${it} put in at my own cost by a licensed and insured contractor, matching what is in the rest of my home. If you believe that needs a vote, tell me the provision.`,
      'If you need more time to decide who pays, tell me whether the work may go ahead now, with neither of us giving up its position on the cost.',
      'Check the same spot in the other homes built like mine. If it is missing there too, one contractor for all of them should cost each home less.',
    ].map((x, i) => `${i + 1}. ${x}`),
    '',
    `If I have no answer by ${by}, I will ${law ? 'follow up on the records request and ' : ''}ask that this be put on the agenda of the next board meeting.`,
    '',
    'Please reply to this email.',
    ...([name, home].filter(Boolean).length ? ['', ...[name, home].filter(Boolean)] : []),
  ].join('\n');
}

export const MISSING_STEPS = [
  { title: 'Take two photos today', text: 'The bare spot, and a part of the same attic or wall that has it. Put something in the picture for scale, and keep the date.' },
  { title: 'Look for signs that it was removed', text: 'Torn edges, new drywall, or loose pieces near an old repair. If the association’s crew took it out, the association should put it back.' },
  { title: 'Ask two separate questions', text: 'May the work be done now, and who pays in the end. The letter keeps them apart, so an argument about money does not cost you another summer or winter.' },
  { title: 'Ask your electric or gas company about a rebate', text: 'Some offer a free home energy check or money toward insulation. If you end up paying yourself, ask before the work starts.' },
  { title: 'Do not start until the board says yes in writing', text: 'If the association owns that space, work without permission can bring a fine.' },
];
