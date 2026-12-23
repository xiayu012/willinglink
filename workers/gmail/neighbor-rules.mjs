// 邻居不守规矩（2026-12-16，从覆盖地图第一大缺口来：噪音、烟味、施工时间、租客、垃圾——312 个帖子）。
// 业主对业主，再请董事会执行；没有后台流程，业主从自己的邮箱发。信是第一人称、中性、不指责，不留 [方括号]，没填的整句省掉。
// 只写 2026-12-16 读过原文的两条：
//   加州 Civil Code §5975(a)（leginfo.legislature.ca.gov）：除非章程另有规定，章程里的约束可以由任何业主或协会执行；(c) 胜诉方得律师费；
//   起诉前必须先尝试 ADR：§5930（leginfo.legislature.ca.gov）。
//   佛州 Fla. Stat. §718.303(1)（flsenate.gov 2025 版，仅公寓）：协会或业主可以对违规的业主、租客和访客提起诉讼，胜诉方得律师费。
// 业主自己也能要求执行的各州条文在 owner-enforces.mjs（2026-12-23 查遍 56 辖区）；没读到的州不写条文号。
import { greeting, human } from './dates.mjs';
import { addDays, fineToday } from './fine-dispute.mjs';
import { ownerEnforcesLine } from './owner-enforces.mjs';
import { stayOutNotice } from './unproven-notices.mjs';

export const NEIGHBOR_RULES_DAYS = 7;
export const PROBLEMS = {
  noise: { label: 'Noise', phrase: 'noise from your unit' },
  smoke: { label: 'Smoke or odor', phrase: 'smoke or odor coming into my home from your unit' },
  construction: { label: 'Construction hours', phrase: 'construction work at hours the community rules do not allow' },
  tenants: { label: 'The people renting a unit', phrase: 'the conduct of the people living in your unit' },
  trash: { label: 'Trash or items in shared areas', phrase: 'trash or belongings left in a shared area' },
  parking: { label: 'Parking', phrase: 'a vehicle parked where the community rules do not allow' },
  // 读帖 2026-12-23（1938t2m，佛州公寓）：一辆有住户贴纸的皮卡贴着停，车门打不开，一天多用不了车。
  // 归到“停车”时，信里请董事会一周内书面答复，等于让人一周没车。这件事缺的不是执行规则，是一个电话：
  // 贴纸对应哪一户只有协会查得到。所以只要今天做的事：查出是谁、打电话请他挪；找不到人，告诉我谁能决定拖车。
  // 对方多半是没停好，不说他故意，也不教人自己叫拖车（位子不是他的，各州规矩不同，这里没读过条文）。
  car_blocked_now: { label: 'A vehicle is blocking mine right now', phrase: 'a vehicle parked so that I cannot use mine' },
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
  // 读帖 2026-12-23（1vlu5b3，亚特兰大公寓：一位住户停了药，砸门、撞门四十分钟，警察来了又让她回家；1wjb6cf，加州公寓：楼上租客天天尖叫，业主一说他，投诉的人轮胎就被划了）。
  // 原来归到“隐患”，信里说人家“有破围栏”，还叫用户先给对方留字条。评论都说“这不是协会的事，找警察”，只对了一半：
  // 赶人、判断有没有病，协会做不了也不该做；但只有协会能一次通知到每一户、查门锁、留住公共区的录像、找到那一户的业主和紧急联系人、把各家零散的报告合成一份给警察。
  // 所以信只要这几样。不写对方有什么病，不要求协会赶人，默认不许透露是谁说的，也不给对方留字条。去精神科评估由谁申请各州不同，56 个辖区没查，只写成要问清的问题。
  resident_frightens_people: { label: 'A resident who threatens or frightens people', phrase: 'a resident who is frightening people here' },
  // 读帖 2026-12-23（hxjrzq）：邻居交的图没画出整个加建，批了以后盖起一千五百平方尺，挡了山景；会上他答应交降低屋顶的新图，没交，继续盖。
  // 董事会回信说“邻居的批准您无权申诉”。申诉批准和“盖的是不是批的那样”是两件事，后一件本来就归协会查。所以不争申诉权，
  // 只请它把批的图和现场放在一起对，没画的那部分补报再审，会上答应的事给个日期。批的图里要是真画了，这件事按批准算。
  built_beyond_approved_plans: { label: 'Building more than the approved plans show', phrase: 'an addition that, as I understand it, goes beyond the plans the association approved' },
  // 读帖 2026-12-23（1vx0y50，加州独栋：新邻居车多，绕着走我加宽的车道去开卡车，又把拖车停在我门前；同类 1vjifal、17guytp、1stwgce、oaea75 等十来帖）。
  // 原来归到“抄近路”，请人家管好孩子、给全小区批牌子；归到“停车”，又说对方违反停车规定。两样都不对：车道是我家的，根子多半是对方没地方停。
  // 所以先把话说开，顺便问他缺不缺地方。协会不管谁踩了我家的地，但只有它能说清多出来的车停哪、有没有临时许可、门前的路归谁管、堵了找谁。
  // 不写对方擅闯，不写哪条法：有的车道在公共地上或有通行权，先请协会把图拿出来。
  using_my_driveway: { label: 'Using or blocking my driveway', phrase: 'people using or blocking a driveway that is not theirs' },
  other: { label: 'Something else', phrase: 'a problem with the community rules' },
};
/** 批过，但盖的和批的图对不上。只认图纸没画、超过批准、答应的新图没交这几种说法；从没报批的仍归上一类。 */
const BEYOND = /\b(?:plans?|drawings?|documents|application)\b[^.;]{0,40}\b(?:did not|didn['’]?t|does not|doesn['’]?t|do not|don['’]?t|never|failed to)\s+(?:show|outline|include|mention|disclose|describe)|\b(?:not (?:shown|outlined|included|disclosed) (?:in|on)|beyond|(?:larger|bigger|taller|higher|different) (?:than|from))\b[^.;]{0,30}\b(?:plans?|drawings?|approv\w+)\b|\b(?:never|not|didn['’]?t|hasn['’]?t)\b[^.;]{0,25}\b(?:new|revised|updated|corrected) (?:plans?|drawings?)\b/i;
const BUILDING = /\b(additions?|extensions?|(?:second|third|upper) (?:story|floor|level)|roof(?:line)?|remodel\w*|renovation|garage|deck|patio|shed|fence|wall|pool)\b/i;
const DEVICE = /\b(spikes?|spike mats?|chil(?:l)?i(?: powder)?|pepper|mothballs?|ultrasonic|(?:high|ultra)[- ]frequency|high[- ]pitched|(?:sound|noise) (?:device|machine|emitter)|deterrents?|repell[ae]nts?|repellers?)\b/i;
const SHARED = /\b(common|shared|walkways?|sidewalks?|paths?|hallways?|corridors?|courtyards?|stairs|stairwells?|lobby|breezeways?)\b/i;
/** 说的是没报批就动工，却被归成院子没打理或其他的，也改过来。 */
const NOT_APPROVED = /\b(without|no|not|never|didn['’]?t|hasn['’]?t|haven['’]?t|wasn['’]?t|weren['’]?t|unapproved)\b[^.;]{0,50}\b(approv\w*|permission)\b|\bunapproved\b/i;
const CHANGE = /\b(plant(ed|ing|s)?|built|build(ing)?|install(ed|ing)?|put (in|up)|paint(ed|ing)?|added|adding|erected|fences?|sheds?|decks?|patios?|(spot|flood)?lights?|lighting|trees?|palms?|hedges?)\b/i;
/** 现在就动不了车：打不开门、开不出来。说的是以前或经常的，仍按平常的停车投诉写。 */
const STUCK = /\b(can(?:['’]?t|not)|could(?: not|n['’]?t)|unable to|not able to)\b[^.;]{0,40}\b(open|get (?:in|into|out|my (?:car|truck|vehicle))|move my|use my|leave|back out|pull out|drive)\b|\b(blocked|boxed) (?:me |us )?in\b|\bblock(?:ing|s) (?:me|us|my (?:car|truck|vehicle|driveway|garage)|our (?:car|driveway|garage))\b/i;
const OVER = /\b(every (?:day|night|week|weekend|morning|evening)|most (?:days|nights|weekends)|often|keeps?|constantly|regularly|repeatedly|again and again|last (?:week|month|year)|several times|sometimes|used to|always)\b/i;
/** 挑选的 AI 有时把“州：佛罗里达。物业：公寓。请董事会执行规则”也塞进经过里（同一帖）；这些不是发生了什么，信里别处已经写了。 */
const plain = (x) => {
  const all = String(x || '').trim().split(/(?<=[.!?])\s+/);
  const kept = all.filter((s) => !/^(state|property|vehicle|home type|location)\s*:/i.test(s) && !/^(please )?ask the (board|association|hoa|manager)\b/i.test(s));
  return (kept.length ? kept : all).join(' ');
};
const LIGHTS = /\b((spot|flood|landscape )?lights?|lighting|leds?)\b/i;
const PLANTS = /\b(trees?|palms?|hedges?|bushes|shrubs|bamboo|plants)\b/i;
const FENCED = /\b(fenced?|gates?|climb\w*|jump\w*|broke in|breaks? in|back ?yard)\b/i;
const SHORTCUT = /\b(short ?-?cuts?|cut(s|ting)? (through|across)(?! (\w+ )?(\w+ )?(fences?|walls?|wires?|pipes?|cables?|roots?|branch\w*|trees?|hedges?)\b)|foot ?paths?|walk(s|ing)? (through|across) (my|our|people['’]s|private|the) (\w+ )?(yards?|lots?|property|properties|lawns?))\b/i;
const PLACE = /\b(schools?|church|temple|mosque|stores?|shops?|clinic|office|college|campus|gym|daycare)\b/i;
/** 砸别人家的门、想闯进来、扬言伤人、划轮胎：不是噪音，也不是隐患。狗追人咬人仍归宠物。 */
const FRIGHTENS = /\b(pound|bang|slam|kick|beat)\w* (?:\w+ ){0,2}(?:on|into|at|against) (?:\w+ ){0,2}(?:my|our|their|his|her|people['’]?s|neighbors['’]?|residents['’]?|multiple|several|other)\b[^.;]{0,25}\bdoors?\b|\btr(?:y|ied|ies|ying) to (?:force|break|get|push) (?:\w+ ){0,3}(?:in|into|entry|through|open)\b[^.;]{0,30}\b(?:doors?|units?|homes?|cars?|condos?|apartments?)\b|\bthreaten\w* (?:to (?:kill|hurt|harm|attack|burn|shoot|stab|beat)|me|us|my (?:family|wife|husband|kids|children)|people|neighbors|residents|other (?:neighbors|residents|owners))\b(?! with (?:a |an )?(?:fines?|lawsuits?|legal|lawyers?|suing))|\bslash\w* (?:\w+ ){0,3}tires?\b/i;
/** 走、停、掉头用我家车道，或反复堵在车道口。此刻就被堵住、动不了车的，前面已经归到 car_blocked_now。 */
const MY_DRIVEWAY = /\b(us(?:e|es|ed|ing)|walk\w*|cross(?:es|ed|ing)?|driv(?:e|es|ing)|turn(?:s|ed|ing)? around|park(?:s|ed|ing)?|block(?:s|ed|ing)?|pull(?:s|ed|ing)? (?:in|into|up)|cut(?:s|ting)?)\b[^.;]{0,50}\b(?:my|our) (?:[\w'’]+ ){0,2}driveway\b/i;
const BLOCKS_DRIVEWAY = /\bblock\w*|\b(?:across from|opposite|in front of|behind|at the end of) (?:my|our) (?:[\w'’]+ ){0,2}driveway\b|\b(?:back(?:ing)?|get(?:ting)?|pull(?:ing)?) out\b/i;
/** 说的明明是放在公共地方的东西，却被归成隐患、噪音、垃圾或其他的，由代码改过来。 */
export const problemKind = (problem, what = '') => (['unsafe', 'noise', 'trash', 'smoke', 'pets', 'other', ''].includes(problem) && DEVICE.test(what) && SHARED.test(what) ? 'item_placed_in_shared_area'
  : ['noise', 'unsafe', 'tenants', 'other', ''].includes(problem) && FRIGHTENS.test(what) && !/\bdogs?\b[^.;]{0,30}\b(attack|chas|bit|threaten)/i.test(what) ? 'resident_frightens_people'
  : ['parking', 'other', ''].includes(problem) && STUCK.test(what) && !OVER.test(what) ? 'car_blocked_now'
  : ['construction', 'yard', 'unsafe', 'changed_without_approval', 'other', ''].includes(problem) && BEYOND.test(what) && BUILDING.test(what) ? 'built_beyond_approved_plans'
  : ['entering', 'other', ''].includes(problem) && SHORTCUT.test(what) ? 'people_cutting_through'
  : ['parking', 'entering', 'people_cutting_through', 'other', ''].includes(problem) && MY_DRIVEWAY.test(what) ? 'using_my_driveway'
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
const DRIVEWAY_ASKS = [
  'Say in writing where extra cars, guests\' cars, work trucks and trailers may be parked, and whether a home can get a short-term permit during a move or a project',
  'Put one line in the next notice to all homes: a driveway belongs to the home it serves, so please ask first, keep the end of it clear, and tell guests and workers the same',
  'Say who controls the street here, the association or the city or county, and whom to call when a vehicle blocks a driveway, including at night',
];
const NO_PARKING_ASK = 'If the association controls the street, mark the spots where a parked vehicle keeps a driveway from being used';
// 只有协会做得到的几样。联名信也用这一份：越多人签，越没法说成两家不和。
const SAFETY_ASKS = [
  'Send every home one short safety message now: call 911 if someone tries to get in or threatens anyone, do not open the door or argue, and send dated notes and video to one named contact. Leave out names and any guess about the cause',
  'Check today that entry doors, gates, locks and lights work, and keep all camera recordings from the dates of these incidents so the police can have them',
  'Name one person who puts the reports from all homes, with the police case numbers, into one record and gives it to the police',
  'Contact the owner of the unit, and the family or emergency contact on file, and ask them to step in and get help for the person. Do not say who reported it',
  'Have the association\'s attorney tell the board now which steps are open to it under the documents and in court, and who can ask the court or the county crisis team for an emergency evaluation',
];
const beyondAsks = (/** @type {string} */ rule) => [
  'Send me the application, the drawings that were approved, the date and any conditions',
  'Compare those drawings with what is being built, on site, and tell me in writing where the two differ: size, height and position',
  'If the drawings did not show part of it, ask the owner to apply for that part now and to pause work on it until it is decided. Work that was approved can go on',
  `Decide that part under ${rule ? `the rule I understand applies (${t(rule)})` : 'the same guidelines as every other home, including any on views and neighbors'}, and give the reason`,
  'If the owner agreed to change the plans, tell me what was agreed and the date the new drawings are due',
];
/** 请邻居一起签的那几条：放在公共地方的东西人人都碰得到；没报批的改动，两边和后面的邻居多半也看得到。 */
export function neighborRulesJointItems({ problem = '', what = '' }) {
  const kind = problemKind(problem, what);
  if (kind === 'resident_frightens_people') return SAFETY_ASKS;
  if (kind === 'changed_without_approval') return [
    'Tell us whether the association received an application for each of these changes, and what it decided',
    'If there was no application, ask the owner to apply now and decide it by the same standards as every other home',
    ...(LIGHTS.test(what) ? ['Ask the owner to keep the lights on their own lot while this is decided'] : []),
  ];
  if (kind === 'built_beyond_approved_plans') return beyondAsks('').map((x) => x.replace('Send me', 'Send us').replace('tell me', 'tell us'));
  if (kind === 'using_my_driveway') return [...DRIVEWAY_ASKS, ...(BLOCKS_DRIVEWAY.test(what) ? [NO_PARKING_ASK] : [])];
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
/**
 * 读帖 2026-12-23（1vxgcxn，加州联排：理事当面训我家狗没牵绳，自己却在公共路上摆着一盘狗粪；“邻居正好是理事或会长”的帖子有三十来个）。
 * 投诉的就是理事时，信会落到他本人手里。只请别的理事或物业来处理、来回信，按对别家一样的标准；不说他滥权，也不引回避的法条（各州没有逐一查）。
 */
const directorLines = (onBoard) => (onBoard ? ['', 'This neighbor is a member of the board. Please have the other directors or the manager decide this and answer me, by the same standard as for any other home. I ask for nothing more than that.'] : []);

/** 写给董事会那封的标题：抄近路不是请它执行规则；车被堵住要让人扫一眼就知道今天要动。 */
export const boardSubject = (problem, what = '') => (problemKind(problem, what) === 'people_cutting_through' ? 'People cutting through our yards: five requests' : problemKind(problem, what) === 'resident_frightens_people' ? 'Please act today: residents are not safe' : problemKind(problem, what) === 'car_blocked_now' ? 'Please call today: a vehicle is blocking mine' : problemKind(problem, what) === 'built_beyond_approved_plans' ? 'Please compare the approved plans with what is being built' : problemKind(problem, what) === 'using_my_driveway' ? 'Driveways and extra vehicles: a few requests' : 'Please enforce the community rules');

export function neighborRulesLetter({ problem: asked = 'noise', neighbor = '', unit = '', what: told = '', when = '', rule = '', hoaName = '', name = '', home = '', today = fineToday() }) {
  const what = plain(told);
  const due = human(addDays(today, NEIGHBOR_RULES_DAYS));
  const problem = problemKind(asked, what);
  const shared = problem === 'item_placed_in_shared_area';
  // 吓到人的住户，不去给他留字条。
  if (problem === 'resident_frightens_people') return '';
  // 夹在雨刷下的字条，不是信：不提董事会，不留底，留个电话就行。
  if (problem === 'car_blocked_now') return [
    'Hello,', '',
    'Your vehicle is parked so close to mine that I cannot use my car. Could you please move it as soon as you see this?',
    'If something keeps you from moving it, call or text me and we will work it out.',
    '', 'Thank you.',
    ...[name, home].filter(Boolean).length ? ['', ...[name, home].filter(Boolean)] : [],
  ].join('\n');
  if (problem === 'built_beyond_approved_plans') return [
    neighbor ? greeting(t(neighbor)) : unit ? `To the owner of ${t(unit)},` : 'To my neighbor,',
    '',
    'I am writing about the building work at your home. I would rather settle this between us while it can still be changed at a small cost.',
    ...(what ? [`What I notice: ${t(what)}.`] : []),
    '',
    'Could you please:',
    '1. Show me the drawings you are building from, with the finished height and size.',
    '2. Come and look at it from my side before the next part goes up. A pole or tape at the finished height would show us both what it will look like.',
    `3. Tell me by ${due} which parts you could still lower, move or leave out.`,
    '',
    `I am also asking the ${hoaName ? `board of ${t(hoaName)}` : 'board'} to compare the approved drawings with the work, so that you and I both know where it stands.`,
    'Thank you.',
    ...[name, home].filter(Boolean).length ? ['', ...[name, home].filter(Boolean)] : [],
  ].join('\n');
  // 新搬来的多半不知道这条车道归谁。不提董事会，不留狠话；先问他缺不缺地方。
  if (problem === 'using_my_driveway') return [
    neighbor ? greeting(t(neighbor)) : unit ? `To the owner of ${t(unit)},` : 'Hello,',
    '',
    'I would like to sort out one thing directly with you: my driveway.',
    ...(what ? [`What I notice: ${t(what)}.`] : []),
    ...(when ? [`When it happens: ${t(when)}.`] : []),
    '',
    'Could you please:',
    BLOCKS_DRIVEWAY.test(what) ? '1. Keep the end of my driveway clear, with enough room for me to turn in and out.' : '1. Ask me first before anyone uses it.',
    '2. Tell your guests and anyone who works at your home the same.',
    '3. Tell me if you are short of space for vehicles. I would like to help ask the association where they can go.',
    '',
    'If something comes up, talk to me and we will work it out.',
    'Thank you.',
    ...[name, home].filter(Boolean).length ? ['', ...[name, home].filter(Boolean)] : [],
  ].join('\n');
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
  // 进了围起来的院子、翻墙、一再进来：客气的字条不够，要一张日后能拿给警察看的（2026-12-23，wynsao）。
  if (problem === 'entering' && FENCED.test(what)) return stayOutNotice({ neighbor, enteredWhen: when, name, home });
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

export function neighborRulesBoardLetter({ problem: asked = 'noise', state = '', condo = false, unit = '', what: told = '', when = '', rule = '', firstWritten = '', reported = '', keepPrivate = false, onBoard = false, hoaName = '', name = '', home = '', today = fineToday() }) {
  const what = plain(told);
  const due = human(addDays(today, NEIGHBOR_RULES_DAYS));
  const problem = problemKind(asked, what);
  const shared = problem === 'item_placed_in_shared_area';
  if (problem === 'car_blocked_now') return [
    hoaName ? `To the Board of Directors and the manager, ${hoaName}` : 'To the Board of Directors and the manager',
    '',
    `A vehicle is parked so that I cannot use mine${unit ? ` (${t(unit)})` : ''}. I need your help today.`,
    ...(what ? [`What happened: ${t(what)}.`] : []),
    ...(when ? [`Since: ${t(when).replace(/^since /i, '')}.`] : []),
    '',
    'Please, today:',
    `1. Look up the vehicle by its resident sticker or plate, and call the owner to move it. ${keepPrivate ? 'Please do not give the owner my name.' : 'You can give the owner my contact details.'}`,
    '2. If you cannot reach the owner, tell me who can decide to have it moved, and which towing company the association uses.',
    '3. Reply to me today with what you have done, even if it is only that you left a message.',
    '',
    `Once it is moved, that settles it for me. A reminder to the owner about parking inside the lines${rule ? ` (${t(rule)})` : ''} would be enough.`,
    ...[name, home].filter(Boolean).length ? ['', ...[name, home].filter(Boolean)] : [],
  ].join('\n');
  if (problem === 'resident_frightens_people') {
    const soon = human(addDays(today, 2));
    return [
      hoaName ? `To the Board of Directors and the manager, ${t(hoaName)}` : 'To the Board of Directors and the manager',
      '',
      `People here are being threatened or frightened by a resident${unit ? ` (${t(unit)})` : ''}, and I am worried that someone will be hurt. Emergencies go to 911. I am not asking the association to do the work of the police, to remove anyone or to decide what the cause is. I am asking for the steps that only the association can take.`,
      ...(what ? ['', `What happened: ${t(what)}.`] : []),
      ...(when ? [`When: ${t(when)}.`] : []),
      ...(rule ? [`The rule I understand applies: ${t(rule)}.`] : []),
      ...(reported ? [reportedLine(t(reported)).replace(' Nothing has changed.', ' It has not stopped.')] : []),
      '',
      'Please:',
      ...SAFETY_ASKS.map((x, i) => `${i + 1}. ${x}.`),
      '',
      `Please write to me by ${soon} which of these are done and who is handling the rest. If one needs a board decision, please hold an emergency meeting instead of waiting for the next regular one.`,
      ...directorLines(onBoard),
      '',
      'Please do not give my name or unit to this person or to anyone who may pass it on. I am afraid of what could follow.',
      ...[name, home].filter(Boolean).length ? ['', ...[name, home].filter(Boolean)] : [],
    ].join('\n');
  }
  if (problem === 'built_beyond_approved_plans') return [
    hoaName ? `To the Board of Directors and the architectural committee, ${t(hoaName)}` : 'To the Board of Directors and the architectural committee',
    '',
    `I am writing about building work at ${unit ? t(unit) : 'a neighboring home'}. I am not appealing the approval my neighbor was given. I am asking the association to check whether the work matches it.`,
    ...(what ? [`What happens: ${t(what)}.`] : []),
    ...(when ? [`When: ${t(when)}.`] : []),
    ...(reported ? [reportedLine(t(reported))] : []),
    '',
    'Please:',
    ...beyondAsks(rule).map((x, i) => `${i + 1}. ${x}.`),
    '',
    `If the approved drawings do show all of it, tell me so and send them, and that answers the first question. Please reply by ${due}. Each week of building makes a change harder and more costly for my neighbor too.`,
    'If the board and the committee each leave this to the other, tell me which of them decides, and put it on the agenda of the next open board meeting.',
    ...directorLines(onBoard),
    ...(keepPrivate ? ['', 'Please do not give my name to the owner. Comparing the drawings with the work does not require it.'] : []),
    ...[name, home].filter(Boolean).length ? ['', ...[name, home].filter(Boolean)] : [],
  ].join('\n');
  if (problem === 'using_my_driveway') {
    const asks = [...DRIVEWAY_ASKS, ...(BLOCKS_DRIVEWAY.test(what) ? [NO_PARKING_ASK] : []), 'If the plat or the documents let anyone else use my driveway, send me that page. If nothing does, please say so'];
    return [
      hoaName ? `To the Board of Directors and the manager, ${t(hoaName)}` : 'To the Board of Directors and the manager',
      '',
      `I am writing about people using or blocking my driveway${unit ? ` (${t(unit)})` : ''}. I am not asking the association to settle who may walk or drive on my lot. I am asking for a few things that only the association can answer or do.`,
      ...(what ? [`What happens: ${t(what)}.`] : []),
      ...(when ? [`When: ${t(when)}.`] : []),
      ...(rule ? [`The rule I understand applies: ${t(rule)}. Please apply it as you would to any other home.`] : []),
      ...(firstWritten ? [`I wrote to the neighbor on ${t(firstWritten)}. It has continued.`] : []),
      ...(reported ? [reportedLine(t(reported))] : []),
      '',
      'Please:',
      ...asks.map((x, i) => `${i + 1}. ${x}.`),
      '',
      `Please answer each point in writing by ${due}. If a step needs a board decision, put it on the agenda of the next open board meeting and tell me the date.`,
      ...directorLines(onBoard),
      ...(keepPrivate ? ['', 'Please do not give my name to the neighbor.'] : []),
      ...[name, home].filter(Boolean).length ? ['', ...[name, home].filter(Boolean)] : [],
    ].join('\n');
  }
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
  // 虫鼠和进我院子拍照这两样，对方不是在违反章程，不写这一句。
  const law = ['pests', 'entering'].includes(problem) ? '' : ownerEnforcesLine(state, condo);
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
    ...directorLines(onBoard),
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
  resident_frightens_people: 'the police non-emergency line',
  built_beyond_approved_plans: 'the city or county building department',
};

export function neighborReport({ problem: asked = 'noise', unit = '', what = '', when = '', name = '', home = '' }) {
  const problem = problemKind(asked, what);
  const agency = AGENCY[/** @type {keyof typeof AGENCY} */ (problem)];
  if (!agency) return '';
  if (problem === 'resident_frightens_people') return [
    'To the police, about a resident several homes have called about',
    '',
    'This is not an emergency report; for anything happening now, I will call 911. I am writing so that the separate calls are looked at together.',
    ...(unit ? [`Where: ${t(unit)}.`] : []),
    ...(what ? [`What happened: ${t(what)}.`] : []),
    ...(when ? [`When: ${t(when)}.`] : []),
    '',
    'Please:',
    '1. Give me the report number, and add this to any earlier reports about the same person.',
    '2. Send an officer trained for a mental health crisis, or the county\'s mobile crisis team if there is one, on the next call. Tell me how to ask for them.',
    '3. Tell me who can ask for an emergency evaluation here, at which office, and whether people who saw the behavior recently can sign the request.',
    '4. Tell me how the association can send you camera recordings and one list of incidents from all homes.',
    'Please do not give my name to this person unless the law requires it.',
    ...[name, home].filter(Boolean).length ? ['', ...[name, home].filter(Boolean)] : [],
  ].join('\n');
  const p = PROBLEMS[/** @type {keyof typeof PROBLEMS} */ (problem)];
  // 市里只管许可，不管协会的规矩和风景，所以只问许可图和现场对不对得上。
  if (problem === 'built_beyond_approved_plans') return [
    `To ${agency}`,
    '',
    `I live next to building work${unit ? ` at ${t(unit)}` : ''}. Please tell me whether it has a permit, how I can see the permit drawings, and whether an inspector can check that the size and height match them.`,
    ...(what ? [`What I see: ${t(what)}.`] : []),
    'I know the homeowners association\'s own rules are not yours to decide. I am asking only about the permit.',
    ...[name, home].filter(Boolean).length ? ['', ...[name, home].filter(Boolean)] : [],
  ].join('\n');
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
