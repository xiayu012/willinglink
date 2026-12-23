// 邻居不守规矩（2026-12-16，从覆盖地图第一大缺口来：噪音、烟味、施工时间、租客、垃圾——312 个帖子）。
// 业主对业主，再请董事会执行；没有后台流程，业主从自己的邮箱发。信是第一人称、中性、不指责，不留 [方括号]，没填的整句省掉。
// 只写 2026-12-16 读过原文的两条：
//   加州 Civil Code §5975(a)（leginfo.legislature.ca.gov）：除非章程另有规定，章程里的约束可以由任何业主或协会执行；(c) 胜诉方得律师费；
//   起诉前必须先尝试 ADR：§5930（leginfo.legislature.ca.gov）。
//   佛州 Fla. Stat. §718.303(1)（flsenate.gov 2025 版，仅公寓）：协会或业主可以对违规的业主、租客和访客提起诉讼，胜诉方得律师费。
// 别的州一律不写条文号（没读过）。
import { greeting, human } from './dates.mjs';
import { addDays, fineToday } from './fine-dispute.mjs';

export const NEIGHBOR_RULES_DAYS = 7;
export const PROBLEMS = {
  noise: { label: 'Noise', phrase: 'noise from your unit' },
  smoke: { label: 'Smoke or odor', phrase: 'smoke or odor coming into my home from your unit' },
  construction: { label: 'Construction hours', phrase: 'construction work at hours the community rules do not allow' },
  tenants: { label: 'The people renting a unit', phrase: 'the conduct of the people living in your unit' },
  trash: { label: 'Trash or items in shared areas', phrase: 'trash or belongings left in a shared area' },
  parking: { label: 'Parking', phrase: 'a vehicle parked where the community rules do not allow' },
  pets: { label: 'Pets', phrase: 'a pet that does not follow the community rules' },
  yard: { label: 'Overgrown yard or run-down exterior', phrase: 'the upkeep of the yard or the outside of the home, which the community rules ask owners to maintain' },
  unsafe: { label: 'A hazard next door', phrase: 'a condition at your home that looks unsafe, such as a damaged fence, a dangerous tree or accumulated junk' },
  // 2026-12-23，r/HOA 1qqs3wv（加州公寓）：有人在公共走道先撒辣椒粉、再铺钉垫、再装高频声音器，拆一样换一样。
  // 归到“邻居家的隐患”时，写给董事会的信变成“您家有破围栏”，还叫用户自己删。这块地不是任何一户的，协会不用等谁同意就能拿走，
  // 所以要三件事：先拿走或关掉；一封管住所有同类东西的通知，不再一样一样追；问清那一户想挡住什么（宠物、噪音），用正当办法解决。
  // 高频声大人常听不见，“我听了没事”不算查过，所以要看型号和频率。键名写长，是给挑选的 AI 看得懂。
  item_placed_in_shared_area: { label: 'Something put in a shared area (powder, spikes, a sound device)', phrase: 'something put in an area we all share that can hurt people or pets or keep them away' },
  // 车轮 2026-12-19：1aguykw、1dbvovb、1ea5fkv——连排房里老鼠从邻居家过来，自己家治了又来，邻居不治，协会说是民事。
  // 抓手：虫鼠走的是共用的墙和屋顶，只治一户没用；请协会查共用部分、一次治完相连的几户。是不是邻居的错说不准，所以不怪他。
  pests: { label: 'Rats, mice or insects coming from next door', phrase: 'rats, mice or insects that seem to be moving between our homes' },
  // 读帖 2026-12-23（idqdnt，德州）：隔壁夫妇绕过“禁止入内”的牌子进院子拍照，再拿去协会举报几十次。
  // 不说对方举报得不对，只请他别进来、有事先说；给协会那封请它让举报的人站在外面拍，一样看得清规则管的东西。不引法条。
  entering: { label: 'Coming onto my yard or lot', phrase: 'people coming onto my lot without asking me' },
  // 读帖 2026-12-23（1iztzi8，佛州联排；uw33az，宾州）：学生和住户天天抄近路穿过各家院子，业主怕有人摔了要赔，协会说不归它管，章程又不许装围栏。
  // 网站当时只会再申请一次章程明写不许的围栏。真正能马上办的：请学校或那些人要去的地方通知大家走人行道；请协会准许各家在同样的位置立同样的小牌子（它自己叫人立牌子，牌子又常被规则管着）；
  // 说清哪块是私人的；割草的是协会，喷头由它标出来。围栏要改章程，另请它写明要几票。责任归谁各州不同，信里不下结论，也不拿报警吓唬上学的孩子。
  people_cutting_through: { label: 'People taking a shortcut through my yard', phrase: 'people walking through private yards as a shortcut' },
  // 读帖 2026-12-23（1b4g6x6，佛州，开发商还管着协会）：邻居没报批，一口气种了五十棵棕榈，又装了二十盏射灯照进两边院子。
  // 归到“院子没打理”时，信里说他不维护院子，还威胁去市里举报；种树多半不犯市里的规定，那句没有依据。
  // 真正的抓手是报批：有没有申请、批了什么，只有协会知道。先问清楚；没报批就请他补交，按对别家一样的标准审。批过的，这件事就到此为止。
  changed_without_approval: { label: 'Planted, built or lit something without approval', phrase: 'a change at your home that, as I understand it, needed the association\'s approval first' },
  other: { label: 'Something else', phrase: 'a problem with the community rules' },
};
const DEVICE = /\b(spikes?|spike mats?|chil(?:l)?i(?: powder)?|pepper|mothballs?|ultrasonic|(?:high|ultra)[- ]frequency|high[- ]pitched|(?:sound|noise) (?:device|machine|emitter)|deterrents?|repell[ae]nts?|repellers?)\b/i;
const SHARED = /\b(common|shared|walkways?|sidewalks?|paths?|hallways?|corridors?|courtyards?|stairs|stairwells?|lobby|breezeways?)\b/i;
/** 说的是没报批就动工，却被归成院子没打理或其他的，也改过来。 */
const NOT_APPROVED = /\b(without|no|not|never|didn['’]?t|hasn['’]?t|haven['’]?t|wasn['’]?t|weren['’]?t|unapproved)\b[^.;]{0,50}\b(approv\w*|permission)\b|\bunapproved\b/i;
const CHANGE = /\b(plant(ed|ing|s)?|built|build(ing)?|install(ed|ing)?|put (in|up)|paint(ed|ing)?|added|adding|erected|fences?|sheds?|decks?|patios?|(spot|flood)?lights?|lighting|trees?|palms?|hedges?)\b/i;
const LIGHTS = /\b((spot|flood|landscape )?lights?|lighting|leds?)\b/i;
const PLANTS = /\b(trees?|palms?|hedges?|bushes|shrubs|bamboo|plants)\b/i;
const SHORTCUT = /\b(short ?-?cuts?|cut(s|ting)? (through|across)(?! (\w+ )?(\w+ )?(fences?|walls?|wires?|pipes?|cables?|roots?|branch\w*|trees?|hedges?)\b)|foot ?paths?|walk(s|ing)? (through|across) (my|our|people['’]s|private|the) (\w+ )?(yards?|lots?|property|properties|lawns?))\b/i;
const PLACE = /\b(schools?|church|temple|mosque|stores?|shops?|clinic|office|college|campus|gym|daycare)\b/i;
/** 说的明明是放在公共地方的东西，却被归成隐患、噪音、垃圾或其他的，由代码改过来。 */
export const problemKind = (problem, what = '') => (['unsafe', 'noise', 'trash', 'smoke', 'pets', 'other', ''].includes(problem) && DEVICE.test(what) && SHARED.test(what) ? 'item_placed_in_shared_area'
  : ['entering', 'other', ''].includes(problem) && SHORTCUT.test(what) ? 'people_cutting_through'
  : ['yard', 'other', ''].includes(problem) && NOT_APPROVED.test(what) && CHANGE.test(what) ? 'changed_without_approval' : problem);
const HIGH = /\b(ultrasonic|(?:high|ultra)[- ]frequency|high[- ]pitched|(?:sound|noise) (?:device|machine|emitter))\b/i;
const SOUND_CHECK = 'Check any sound device by its make, model and settings, or with a meter or phone app that shows high frequencies. Many adults cannot hear sounds that children and animals hear, so listening for it is not enough';
const SHORTCUT_ASKS = [
  'Approve one small "private yard, please use the sidewalk" sign of the same size and place for every home that wants it, and confirm that nobody will be fined for it',
  'Put one line in the next notice to all homes: the yards are private, please use the sidewalk',
  'Send us the plat or a simple map that shows which strips belong to a home, which to the association and which to another body, such as a community development district',
  'Ask the landscaping company to mark or lower sprinkler heads and fix holes along the path people use, if the association maintains these yards',
  'Tell us what the documents allow now, such as low plants along the lot line, and, for a fence, the exact section that bars it, how many votes would change it and how owners can put that to a vote',
];
/** 请邻居一起签的那几条：放在公共地方的东西人人都碰得到；没报批的改动，两边和后面的邻居多半也看得到。 */
export function neighborRulesJointItems({ problem = '', what = '' }) {
  const kind = problemKind(problem, what);
  if (kind === 'changed_without_approval') return [
    'Tell us whether the association received an application for each of these changes, and what it decided',
    'If there was no application, ask the owner to apply now and decide it by the same standards as every other home',
    ...(LIGHTS.test(what) ? ['Ask the owner to keep the lights on their own lot while this is decided'] : []),
  ];
  if (kind === 'people_cutting_through') return SHORTCUT_ASKS;
  if (kind !== 'item_placed_in_shared_area') return [];
  return [
    'Remove or switch off now anything put in the shared area that can hurt people or pets or keep them away',
    'Send every home one written notice that nothing may be placed, spread or aimed at a shared area without the board\'s written approval',
    ...(HIGH.test(what) ? [SOUND_CHECK] : []),
    'Ask the home involved what problem it is trying to solve and deal with that problem openly, for example with a sign or a pet waste station',
  ];
}
const t = (x) => String(x || '').trim().replace(/[.\s]+$/, '');

/** 写给董事会那封的标题：抄近路不是请它执行规则。 */
export const boardSubject = (problem, what = '') => (problemKind(problem, what) === 'people_cutting_through' ? 'People cutting through our yards: five requests' : 'Please enforce the community rules');

export function neighborRulesLetter({ problem: asked = 'noise', neighbor = '', unit = '', what = '', when = '', rule = '', hoaName = '', name = '', home = '', today = fineToday() }) {
  const due = human(addDays(today, NEIGHBOR_RULES_DAYS));
  const problem = problemKind(asked, what);
  const shared = problem === 'item_placed_in_shared_area';
  // 抄近路的多半不是某一户，这封写给他们要去的地方（学校、教堂、商店），一封管住所有人。
  if (problem === 'people_cutting_through') return [
    neighbor ? greeting(t(neighbor)) : PLACE.test(what) ? 'To the principal or manager,' : 'Hello neighbors,',
    '',
    PLACE.test(what)
      ? 'I live next to you. People going to and from your place walk through private yards as a shortcut, and I am worried that someone will get hurt.'
      : 'Some of us have been walking through private yards as a shortcut. I would like us to sort this out between ourselves, before someone gets hurt.',
    ...(what ? [`What I notice: ${t(what)}.`] : []),
    ...(when ? [`When it happens: ${t(when)}.`] : []),
    '',
    'Could you please:',
    ...(PLACE.test(what)
      ? ['1. Tell families and visitors that the yards are private, and ask them to use the sidewalk.', '2. Remind the staff who watch arrival and departure, if you have them.']
      : ['1. Use the sidewalk or the street, not the yards between our homes.', '2. Tell your children and guests the same.']),
    '3. Tell me if the usual route has a problem that makes people avoid it. I would like to help ask for a fix.',
    '',
    'Nobody is in trouble. I only want everyone to get there safely.',
    'Thank you.',
    ...[name, home].filter(Boolean).length ? ['', ...[name, home].filter(Boolean)] : [],
  ].join('\n');
  const to = neighbor ? greeting(t(neighbor)) : unit ? `To the owner of ${t(unit)},` : 'To my neighbor,';
  return [
    to,
    '',
    `I am writing about ${problem === 'other' ? 'something at or near our homes that I would like to sort out with you' : PROBLEMS[problem]?.phrase || PROBLEMS.other.phrase}. I would rather settle this between us.`,
    ...(what ? [`What I notice: ${t(what)}.`] : []),
    ...(when ? [`When it happens: ${t(when)}.`] : []),
    ...(rule ? [`The community rule I understand applies: ${t(rule)}.`] : []),
    '',
    'Could you please:',
    ...(problem === 'pests'
      ? [`1. Let a pest control company check your home by ${due} and close any openings it finds. We could book one visit for both homes; treating only one tends to send them back and forth.`]
      : shared
        ? [`1. Take it away or switch it off now, and please do not put something else there instead. Everyone who lives here can walk through this area.`]
        : problem === 'entering'
          ? ['1. Ask me first before coming onto my lot.', '2. Tell me directly if something at my home bothers you. I would like the chance to fix it.']
          : problem === 'changed_without_approval'
            ? ['1. Tell me whether the association approved it. If it did, that answers my question.',
              ...(LIGHTS.test(what) ? ['Please also turn the lights so they stay on your own yard.'] : []),
              ...(PLANTS.test(what) ? ['Please also tell me how tall you plan to keep the plants on our side.'] : [])]
            : [`1. Change this by ${due}.`]),
    shared ? '2. Tell me what problem you were trying to solve. If it is pets, noise or people gathering near your home, I would like to help ask the board for a better fix.' : `${problem === 'entering' ? 3 : 2}. Tell me a good time to talk, or what would work for you.`,
    '',
    `I am keeping a copy of this note${hoaName ? ` and, if it continues, I will ask the board of ${t(hoaName)} to step in` : '. If it continues, I will ask the board to step in'}.`,
    // 2026-12-18 jimmy：信里写明后面会怎么做。
    ...(AGENCY[/** @type {keyof typeof AGENCY} */ (problem)] ? [`If it continues, I will also report it to ${AGENCY[/** @type {keyof typeof AGENCY} */ (problem)]}, and I will keep a dated log.`] : []),
    'Thank you.',
    ...[name, home].filter(Boolean).length ? ['', ...[name, home].filter(Boolean)] : [],
  ].join('\n');
}

// 这一栏要的是时间；AI 有时塞进一句话（2026-12-22 噪音帖：印出 “on Management sent warnings”）。不像时间的就不引用它。
const reportedLine = (x) => {
  const s = x.replace(/^(on|since) /i, '');
  if (/^(last|this|in|earlier|yesterday|several|many|a few)\b/i.test(s)) return `I reported this to the association ${s}. Nothing has changed.`;
  if (/\d|^(january|february|march|april|may|june|july|august|september|october|november|december|monday|tuesday|wednesday|thursday|friday|saturday|sunday)\b/i.test(s)) return `I reported this to the association on ${s}. Nothing has changed.`;
  return 'I have already reported this to the association. Nothing has changed.';
};

export function neighborRulesBoardLetter({ problem: asked = 'noise', state = '', condo = false, unit = '', what = '', when = '', rule = '', firstWritten = '', reported = '', keepPrivate = false, hoaName = '', name = '', home = '', today = fineToday() }) {
  const due = human(addDays(today, NEIGHBOR_RULES_DAYS));
  const problem = problemKind(asked, what);
  const shared = problem === 'item_placed_in_shared_area';
  if (problem === 'people_cutting_through') return [
    hoaName ? `To the Board of Directors and the manager, ${t(hoaName)}` : 'To the Board of Directors and the manager',
    '',
    'I am writing about people walking through private yards as a shortcut. I am not asking the association to police it or to accept responsibility for it. I am asking for small steps that only the association can take.',
    ...(what ? [`What happens: ${t(what)}.`] : []),
    ...(when ? [`When: ${t(when)}.`] : []),
    ...(rule ? [`The rule I understand applies: ${t(rule)}.`] : []),
    ...(reported ? [reportedLine(t(reported))] : []),
    '',
    'Please:',
    ...SHORTCUT_ASKS.map((x, i) => `${i + 1}. ${x.replace('Send us', 'Send me').replace('Tell us', 'Tell me')}.`),
    '',
    `Please answer each point in writing by ${due}. If a step needs a board decision, put it on the agenda of the next open board meeting and tell me the date.`,
    ...[name, home].filter(Boolean).length ? ['', ...[name, home].filter(Boolean)] : [],
  ].join('\n');
  const law = state === 'California'
    ? 'Under California Civil Code §5975(a), unless the declaration says otherwise, the covenants and restrictions may be enforced by any owner or by the association. I would rather the association act.'
    : state === 'Florida' && condo
      ? 'Under Fla. Stat. §718.303(1), the association or a unit owner may bring an action against a unit owner, tenant or other invitee who does not comply with the declaration and the association documents.'
      : '';
  return [
    hoaName ? `To the Board of Directors, ${hoaName}` : 'To the Board of Directors',
    '',
    `I am writing about ${problem === 'pests' ? 'rats, mice or insects that seem to be moving between a neighboring home and mine' : PROBLEMS[problem]?.phrase?.replace(/ from your unit| your unit| your home/g, (m) => (m.includes('from') ? ' from a neighboring unit' : m.includes('home') ? ' a neighboring home' : ' a neighboring unit')) || 'a problem with the community rules'}${unit ? ` (${t(unit)})` : ''}.`,
    ...(what ? [`What happens: ${t(what)}.`] : []),
    ...(when ? [`When: ${t(when)}.`] : []),
    ...(rule ? [`The rule I understand applies: ${t(rule)}.`] : []),
    ...(problem === 'pests' ? ['This does not look like something two owners can fix alone: pests can travel through the walls and roof that attached homes share.'] : []),
    ...(firstWritten ? [`I wrote to the owner on ${t(firstWritten)}. It has continued.`] : []),
    // 车轮 2026-12-18：办成一半的帖子里反复出现——早就跟董事会或物业说过，没人管；以及怕邻居知道是谁举报的。
    ...(reported ? [reportedLine(t(reported))] : []),
    ...(law ? ['', law] : []),
    '',
    'Please:',
    ...(problem === 'pests'
      ? ['1. Have a pest control company inspect the walls, roof and other shared parts between our homes, share the report with the owners affected, and close the openings the association is responsible for.',
        'Please also ask it for one price to treat all the connected homes together. Treating one home at a time lets the pests move next door and come back.']
      : shared
        ? ['1. Remove it or have it switched off now, and keep it with a photo and the date. The area is for everyone, so please do not wait for the next complaint or meeting.']
        : problem === 'entering'
        ? ['1. Ask anyone who reports a problem at my home to take photos from the street or their own lot, not from inside mine.',
          'If the association already has photos taken from inside my lot, tell me the date of each one and which notice it was used for. I am not asking who took them.']
        : problem === 'changed_without_approval'
        ? ['1. Tell me whether the association received an application for each part of this, and what it decided. If it was approved, send me the date and any conditions.',
          `If there was no application, ask the owner to apply now, and decide it by the same standards as every other home${PLANTS.test(what) ? ', including how close together and how tall the plants may be' : ''}.${LIGHTS.test(what) ? ' Please ask the owner to keep the lights on their own lot until then.' : ''}`]
        : ['1. Send the owner a written notice that the rule applies.']),
    `2. Tell me in writing, by ${due}, what the association will do.`,
    '3. Tell me who handles complaints like this, so I can report each new incident to the right person.',
    '4. Keep this letter in the association\'s records.',
    ...(shared
      ? ['5. Send the owner one written notice that covers all of it: nothing may be placed, spread or aimed at a shared area without the board\'s written approval. Otherwise each item that is removed can be replaced by a new one.',
        '6. Ask the owner what problem they are trying to solve. If it is pets, noise or people gathering, deal with that openly, for example with a sign or a pet waste station.',
        ...(HIGH.test(what) ? [`7. ${SOUND_CHECK}.`] : [])]
      : []),
    ...(reported ? [`${shared ? (HIGH.test(what) ? 8 : 7) : 5}. If the association has decided not to act, tell me the reason in writing and the date the board decided it, and put this complaint on the agenda of the next open board meeting.`] : []),
    ...(AGENCY[/** @type {keyof typeof AGENCY} */ (problem)] ? ['', `If it continues after ${due}, I will report it to ${AGENCY[/** @type {keyof typeof AGENCY} */ (problem)]} with my dated log.`] : []),
    // 种树、装灯多半不归市里管，不写去举报；下一步是业主本来就能做的：带到公开的董事会会议上。
    ...(problem === 'changed_without_approval' ? ['', `If I have no answer by ${due}, I will bring this up at the next open board meeting.`] : []),
    ...(keepPrivate ? ['', 'Please do not give my name to the owner. Enforcing the rule does not require it.'] : []),
    ...[name, home].filter(Boolean).length ? ['', ...[name, home].filter(Boolean)] : [],
  ].join('\n');
}

/** 加州：起诉前必须先尝试 ADR（Civil Code §5930，只适用于纯声明、禁令、令状救济或限额内的赔偿）。 */
export const californiaAdrNote = 'California requires trying mediation or similar dispute resolution before filing a lawsuit to enforce the rules (Civil Code §5930). Do this with a lawyer if the problem continues.';

// 2026-12-18 jimmy：别只做请求。邻居和董事会不理时，业主一个人就能报给有权上门的机关。不引法条、不说结果。
export const AGENCY = {
  pets: 'animal control',
  noise: 'the police non-emergency line or the city noise officer',
  construction: 'city or county code enforcement',
  trash: 'city or county code enforcement',
  yard: 'city or county code enforcement',
  unsafe: 'city or county code enforcement',
  item_placed_in_shared_area: 'the police non-emergency line',
  pests: 'the city or county health department',
  entering: 'the police non-emergency line',
};

export function neighborReport({ problem: asked = 'noise', unit = '', what = '', when = '', name = '', home = '' }) {
  const problem = problemKind(asked, what);
  const agency = AGENCY[/** @type {keyof typeof AGENCY} */ (problem)];
  if (!agency) return '';
  const p = PROBLEMS[/** @type {keyof typeof PROBLEMS} */ (problem)];
  return [
    `To ${agency}`,
    '',
    `I am reporting ${problem === 'pests' ? 'rats, mice or insects that seem to be moving between attached homes' : p.phrase.replace(' from your unit', '').replace('your home', 'a neighboring home').replace('your unit', 'a neighboring unit')}${unit ? ` (${t(unit)})` : ''}.`,
    ...(what ? [`What happens: ${t(what)}.`] : []),
    ...(when ? [`When: ${t(when)}.`] : []),
    'I have kept a dated log and can give it to you with any recordings or photos.',
    'Please take a report and give me the report number.',
    ...[name, home].filter(Boolean).length ? ['', ...[name, home].filter(Boolean)] : [],
  ].join('\n');
}
