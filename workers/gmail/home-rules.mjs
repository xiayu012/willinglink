// 三个功能的信（2026-12-18，车轮先碾后做，露娜各碾 600 帖；括号里是“办成 / 其中原来没人管”）：
//   宠物规则纠纷（90 / 51）；旗帜、标牌、节日装饰被禁（69 / 45）；公共地或邻居的树威胁我家（35 / 26）。
// 都是业主写给董事会和物业。只引一条读过原文的联邦法：Freedom to Display the American Flag Act of 2005
//   （Pub. L. 109-243，4 U.S.C. §5 note，2026-12-18 读自 govinfo.gov）：公寓、合作公寓、住宅不动产管理协会不得制定或执行
//   限制或阻止成员在自己拥有或专用的住宅物业上悬挂美国国旗的政策；但不排除为保护协会重大利益所必需的、关于时间地点方式的合理限制（§4）。
//   只在选了“美国国旗”时带上，而且把 §4 的限制一起写出，不替业主下结论。宠物那封另引几个州和纽约市保护原有宠物的法条（见 PET_LAW）。其余不引法条。信不留 [方括号]，没填的整句省掉。
import { commonUse } from './common-use.mjs';
import { vehicleLawFor } from './work-vehicle.mjs';
import { addDays, CA_IDR, fineToday } from './fine-dispute.mjs';
import { human } from './dates.mjs';
import { petBoughtJointItems, petBoughtLetter } from './pet-bought.mjs';

export const HOME_RULES_DAYS = 14;
const sentence = (s) => { const t = String(s ?? '').trim().replace(/\s+/g, ' '); return t ? (/[.!?]$/.test(t) ? t : `${t}.`) : ''; };
const t = (x) => String(x ?? '').trim().replace(/[.\s]+$/, '');
const head = (hoaName) => (hoaName ? `To the Board of Directors and the manager, ${hoaName}` : 'To the Board of Directors and the manager');
const sign = (name, home) => ([name, home].filter(Boolean).length ? ['', ...[name, home].filter(Boolean)] : []);

export const PET_ISSUES = {
  stay: 'Let the pets already here stay',
  bought: 'My papers said pets are allowed, then I was told they are banned',
  limit: 'A breed, size or number limit',
  complaint: 'A complaint about my pet (barking, leash, waste)',
  remove: 'I was told to remove my pet',
  fee: 'A pet fee or registration demand',
  walk: 'Where dogs may be walked',
};
const PET_OPEN = {
  limit: "I am writing about the association's limit on pets as it is being applied to my household.",
  complaint: 'I am writing about a complaint the association has raised about my pet.',
  remove: "I am writing about the association's demand that I remove my pet.",
  fee: "I am writing about the pet fee or registration the association is asking of me.",
};
export const PET_WHOSE = { own: 'The pets in my own home', all: 'Every pet already living in the community' };
export const PET_RULE_WHEN = {
  newer: 'After the pets came',
  older: 'Before, but not enforced',
};
// 原有宠物的法条（2026-12-22 查遍 56 辖区，记录在 law-sweeps.mjs“已经养着的宠物可以留下”；下面每条都读过）。
// 一、只管后来才立或改的限制（规定本来就有、只是多年没管的用不上，选了 older 就不写）：加州、内华达不得让业主交出原来合规养着的宠物；
//   夏威夷公寓章程改成禁养时，原来养着的可以留；俄勒冈公寓改宠物限制的章程修正案要至少 75% 业主同意。
// 二、和规定什么时候立的无关（always）：纽约市三户以上的楼，公开养满三个月、楼方知情又没去法院，禁养条款视为放弃——这是唯一一条“不管就算放弃”的成文法，
//   但上诉法院对公寓（condo）说法相反：第二庭 Lamontanero 说管，第一庭 Quiles（234 A.D.2d 130，1996-12-17）说不管，两份都读过，所以信里照实写有分歧。
//   新泽西 62 岁以上、住老年住宅的人，书面通知后可以养；“老年住宅”含公寓、合作公寓和业主协会，这封信本身就是通知。洛克兰县的县法写明不管公寓和合作公寓，不引。
// 其它州没有这样的条文，“多年不管算不算放弃”由法院按个案判，信里只摆事实、请董事会考虑，不下结论。
const PET_LAW = {
  California: { text: 'California Civil Code §4715(c) says that when an association implements a rule restricting the number of pets an owner may keep, the new rule does not stop an owner from continuing to keep a pet the owner already keeps, if the pet otherwise conforms with the earlier pet rules' },
  Nevada: { text: 'Nevada Revised Statutes §116.318(3) says that when an association adopts or amends a provision to restrict the number of pets, the provision must not prohibit an owner from continuing to keep his or her pet in the part of the community the owner uses exclusively, if the pet otherwise conformed to the earlier governing documents' },
  Hawaii: { condo: true, text: 'Hawaii Revised Statutes §514B-156(b) says that a condominium owner who is keeping a pet when an amendment to the bylaws prohibiting pets takes effect, under bylaws that until then allowed pets or did not forbid them, is not subject to the prohibition and may keep the pet' },
  Oregon: { condo: true, text: 'Oregon Revised Statutes §100.410(5)(b) says that in a residential condominium an amendment to the bylaws on pet restrictions is not effective unless at least 75 percent of the owners, or any greater percentage in the bylaws, approved it' },
};
const PET_LAW_NYC = 'New York City Administrative Code §27-2009.1(b) says that in a building with three or more homes, a no-pet provision in a lease is deemed waived when a pet was kept openly for three months or more, the owner of the building or its agent knew, and no court case to enforce the provision was started within that time. It does not apply to a pet that causes damage or a nuisance. Appellate courts have disagreed on whether it covers condominiums. Please tell me when the association first knew of these pets, and whether it started a case within three months';
const PET_LAW_NJ = 'New Jersey law, N.J.S.A. §2A:42-104 and §2A:42-105, lets a resident aged 62 or older in senior citizen housing, including a condominium, cooperative or homeowners association, keep a pet after giving written notice, and does not allow the governing board to require its removal except for the reasons listed in the statute, such as failing to control the pet or clean up after it';
export const PET_LAW_CONDO = Object.keys(PET_LAW).filter((k) => PET_LAW[/** @type {keyof typeof PET_LAW} */ (k)].condo);
/** 这个州保护原有宠物的那一句；不适用就返回空。 */
export function petLaw({ state = '', condo = false, ruleWhen = '', nyc = false, senior = false, own = true }) {
  const end = '. If the association reads this differently, please tell me why in writing.';
  if (state === 'New York') return nyc ? `${PET_LAW_NYC}.` : '';
  if (state === 'New Jersey') return senior ? `${PET_LAW_NJ}.${own ? ' I am 62 or older and live in such housing, and this letter is my written notice.' : ''}` : '';
  const law = PET_LAW[/** @type {keyof typeof PET_LAW} */ (state)];
  if (!law || ruleWhen === 'older') return '';
  const ifs = [...(ruleWhen === 'newer' ? [] : ['the limit was adopted or changed after the pets came to live here']), ...(law.condo && !condo ? ['our association is a condominium'] : [])];
  return `${ruleWhen === 'newer' ? 'The limit was adopted or changed after the pets came to live here. ' : ''}${ifs.length ? `If ${ifs.join(' and ')}, please note this: ` : ''}${law.text}${end}`;
}
const bulletsOf = (x) => String(x ?? '').split(/\s*[;\n]\s*/).map(t).filter(Boolean).map((x1) => `- ${x1[0].toUpperCase()}${x1.slice(1)}.`);
// 夏威夷公寓业主的宠物死后还可以再养（同一条的 a 款），所以那里不写“只到这一只为止”，免得替业主把权利让掉。
const petEnds = (state) => state !== 'Hawaii';

/** 请董事会让原有宠物养到终老的正式申请（2026-12-22，r/HOA jzzbwp：章程写一户一宠，多年没人管，新物业来了突然要罚）。 */
function petStayLetter({ whose = '', ruleWhen = '', pet = '', since = '', story = '', others = '', offer = '', state = '', condo = false, nyc = false, senior = false, hoaName = '', name = '', home = '', today = fineToday() }) {
  const due = addDays(today, HOME_RULES_DAYS);
  const all = whose === 'all';
  const law = petLaw({ state, condo, ruleWhen, nyc, senior, own: !all });
  const asks = [
    all
      ? `Adopt a written exception to the pet limit for every pet that was living in the community on the date of this request, so that each may stay for the rest of its life.${petEnds(state) ? ' The exception ends when that pet is gone, and the limit applies to any new pet.' : ''}`
      : `Confirm in writing that my pets may stay for the rest of their lives, as an exception to the pet limit.${petEnds(state) ? ' The exception is for these pets only. It ends when they are gone, and the limit applies to any new pet.' : ''}`,
    all ? 'Let each household register the pets it already has, so that the association has a complete list and can tell them from new ones.' : 'Give the same exception to every household whose pets already lived here, so that all owners are treated alike.',
    `Put this request on the agenda of the next board meeting, tell me its date by ${due}, and let me speak before the board decides.`,
    'If the answer is no, give me the reasons in writing. If the board believes it cannot grant this itself, tell me which provision prevents it and what vote of the owners would allow it.',
    'Send me the pet limit the association relies on: the document, the section, its wording, and the date it was adopted.',
  ];
  return [
    head(hoaName), '',
    all
      ? "I ask the board to let every pet that already lives in our community stay for the rest of its life, as a written exception to the association's pet limit."
      : "I ask the board to let the pets that already live in my home stay for the rest of their lives, as a written exception to the association's pet limit.",
    ...(t(pet) ? [`${all ? 'The pets' : 'My pets'}: ${t(pet)}${t(since) ? `, living here since ${t(since)}` : ''}.`] : t(since) ? [`${all ? 'Pets have' : 'My pets have'} lived here since ${t(since)}.`] : []),
    ...(sentence(story) ? ['', sentence(story)] : []),
    ...(sentence(others) ? ['', sentence(others)] : []),
    '',
    `Please weigh how long ${all ? 'these pets' : 'my pets'} have lived here and how the limit was applied until now. I am not asking the board to drop the limit.`,
    ...(law ? ['', law] : []),
    ...(bulletsOf(offer).length ? ['', all ? 'What owners with these pets would do:' : 'What I will do:', ...bulletsOf(offer)] : []),
    '',
    'I ask the board to:',
    ...asks.map((x, n) => `${n + 1}. ${x}`),
    '',
    `Until the board has decided, please do not fine ${all ? 'these households' : 'me'} or require any of these pets to be removed.`,
    '',
    `If I have no written answer by ${due}, I will ask other owners to sign the same request and to put a change of the pet limit to a vote of the owners.`,
    '',
    'Please reply to this email.',
    ...sign(name, home),
  ].join('\n');
}

// 不许在人行道或草地遛狗（2026-12-23，r/fuckHOA 16skwok；同类 1ya57u0、1d336dg、1vqre3f）：线上只会问“投诉的证据”，没有替他要回人行道。
// 协会担心的是狗屎，这个担心是真的，所以信里先给董事会一条能答应的路：牵绳、当场捡、谁不捡管谁，对所有人一样。会长自己走人行道，写在经过里就够，不点名。
// 被车吓到、差点被撞：请协会把这封信留档，等于书面告诉过它有危险。不说“出了事就告”。
/** 他抱怨的是遛狗的地方，不是狗本身。 */
export const aboutDogWalking = (/** @type {unknown} */ said) => String(said ?? '').split(/(?<=[.!?。！？])\s+|\n+/).some((s) => /\bwalk(s|ed|ing)?\b/i.test(s) && /\b(dogs?|pets?|pup(py|pies)?)\b/i.test(s) && /\b(sidewalks?|paths?|trails?|walkways?|grass|lawns?|common areas?|driveways?|property|grounds|street)\b/i.test(s) && /\b(not allowed|aren'?t allowed|isn'?t allowed|can'?t|cannot|can not|may not|only|bann?(ed|s)?|prohibit\w*|forbid\w*|forbidden|not permitted|no longer)\b/i.test(s));
const FOOT = /\b(sidewalks?|paths?|trails?|walkways?)\b/i;
const CARS = /\b(cars?|traffic|vehicles?|trucks?|driveway)\b/i;
const placeOf = (where) => (t(where) || 'the sidewalks and shared paths').replace(/^(On|The|Our|All)\b/, (m) => m.toLowerCase()).replace(/^on /i, '');

function petWalkLetter({ where = '', story = '', others = '', offer = '', state = '', condo = false, hoaName = '', name = '', home = '', today = fineToday() }) {
  const due = addDays(today, HOME_RULES_DAYS);
  const place = placeOf(where);
  const law = commonUse(state, condo);
  const asks = [
    'Pause the current rule on where dogs may be walked until the board has decided on this request.',
    `Replace it with one rule for every resident: dogs may be walked on ${place}, on a leash, and waste must be picked up at once.`,
    'Deal with anyone who does not pick up individually, with evidence and the usual notice, instead of limiting every dog owner.',
    `Put this on the agenda of the next board meeting, tell me its date by ${due}, and let owners speak before the board decides.`,
    'Send me the current rule, the date and meeting at which it was adopted, and the provision that lets the board make it. If it changes the recorded documents, send me the result of the owners\' vote and the recorded copy too.',
    ...(condo ? [] : [`Tell me whether the association or the city or county owns ${place}. If it is public, tell me what gives the association a say over who walks there.`]),
    'If the answer is no, give me the reasons in writing and tell me where dogs can be walked away from cars.',
  ];
  return [
    head(hoaName), '',
    `I ask the board to let residents walk their dogs on ${place}, under reasonable conditions that apply to everyone.`,
    ...(sentence(story) ? ['', sentence(story)] : []),
    ...(sentence(others) ? ['', sentence(others)] : []),
    '',
    'Dog waste is a fair concern. Leashes, picking up, and dealing with the few who do not would meet it without keeping everyone else away.',
    ...(law ? ['', `${law.text}${FOOT.test(place) ? ' Walking is what a sidewalk or path is for.' : ''}`] : []),
    ...(bulletsOf(offer).length ? ['', 'What I will do:', ...bulletsOf(offer)] : []),
    '',
    'I ask the board to:',
    ...asks.map((x, n) => `${n + 1}. ${x}`),
    '',
    ...(CARS.test(`${story} ${others}`) ? ['Please keep this letter in the association\'s records as written notice that the current rule sends people and dogs among moving cars.', ''] : []),
    `Until the board has decided, please do not fine anyone under the current rule. If I have no written answer by ${due}, I will ask other owners to sign the same request and to put the rule to a vote of the owners.`,
    '',
    'Please reply to this email.',
    ...sign(name, home),
  ].join('\n');
}

/** 同一件事请邻居联署：走现成的联名信流程 [FG-SM]（special-meeting.mjs），这里只出要求清单。每项不超过 300 字，不带冒号（收信程序会当成标签）。 */
export function petJointItems({ issue = '', state = '', where = '', today = fineToday() }) {
  if (issue === 'bought') return petBoughtJointItems(today);
  if (issue === 'walk') return [
    `Let dogs be walked on ${placeOf(where)}, on a leash and with waste picked up at once, under one rule for every resident`,
    'Pause the current rule on where dogs may be walked, and send no fine under it, until the board has decided',
    'Deal with anyone who does not pick up individually, instead of limiting every dog owner',
    'Decide this at the next board meeting, tell the owners its date, and let them speak first',
  ];
  if (issue !== 'stay') return [];
  return [
    `Let every pet that was living in the community on ${human(today)} stay for the rest of its life, as a written exception to the pet limit${petEnds(state) ? ', with the limit applying to any new pet' : ''}`,
    'Send no fine and require no removal for those pets until the board has decided',
    'Decide this at the next board meeting, tell the owners its date, and let them speak first',
  ];
}

export function petRuleLetter(/** @type {{ issue?: string, where?: string, whose?: string, ruleWhen?: string, pet?: string, since?: string, story?: string, others?: string, offer?: string, state?: string, condo?: boolean, nyc?: boolean, senior?: boolean, hoaName?: string, boughtWhen?: string, documents?: string, told?: string, name?: string, home?: string, today?: string }} */ a) {
  const { issue = '', ruleWhen = '', pet = '', since = '', story = '', others = '', offer = '', state = '', condo = false, nyc = false, senior = false, hoaName = '', name = '', home = '', today = fineToday() } = a;
  if (issue === 'stay') return petStayLetter({ ...a, today });
  if (issue === 'walk') return petWalkLetter({ ...a, today });
  if (issue === 'bought') return petBoughtLetter({ ...a, today });
  const due = addDays(today, HOME_RULES_DAYS);
  const law = issue === 'limit' || issue === 'remove' ? petLaw({ state, condo, ruleWhen, nyc, senior }) : '';
  return [
    head(hoaName), '',
    PET_OPEN[/** @type {keyof typeof PET_OPEN} */ (issue)] ?? 'I am writing about the association\'s pet rules as they are being applied to me.',
    ...(t(pet) ? [`My pet: ${t(pet)}${t(since) ? `, living here since ${t(since)}` : ''}.`] : t(since) ? [`My pet has lived here since ${t(since)}.`] : []),
    ...(sentence(story) ? ['', sentence(story)] : []),
    ...(sentence(others) ? ['', sentence(others)] : []),
    ...(law ? ['', law] : []),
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
// 读帖 2026-12-23（17t465i，密歇根公寓）：旗杆批过一年半，换着挂旗，协会在小区通讯里改口说只许挂国旗，拿“改动外观要批”这一条发警告。
//   最有力的一句是“这个你们批过”，以前没有地方写。协会也有它的难处：挂了一国的旗，就得让人挂另一国的。
//   所以除了要规定，还递一个双方都下得来台的办法：对所有旗一视同仁，只管大小、数量、新旧，不管上面是什么。
const TREATED_ALIKE = ['flag', 'political', 'religious', 'holiday'];
export function displayJointItems({ item = '' }) {
  return item && item !== 'sale' ? [
    'Send every owner the exact rule on flags, signs and decorations, with its date and how it was adopted',
    'Do not fine anyone or remove anything until owners have that rule',
    ...(TREATED_ALIKE.includes(item) ? ['If a limit is needed, adopt one that treats every display the same: size, number, condition and how long, not what it shows'] : []),
  ] : [];
}
export function displayLetter({ item = '', where = '', duration = '', told = '', approved = '', hoaName = '', name = '', home = '', today = fineToday() }) {
  const due = addDays(today, HOME_RULES_DAYS);
  const what = ITEM[/** @type {keyof typeof ITEM} */ (item)] ?? ITEM.other;
  return [
    head(hoaName), '',
    `I am writing about ${what}${t(where) ? ` ${/^(on|in|at|by|near|from)\b/i.test(t(where)) ? '' : 'at '}${t(where)}` : ' at my home'}.`,
    ...(sentence(told) ? [`What I was told: ${sentence(told)}`] : []),
    ...(sentence(approved) ? ['', `The association already approved this: ${sentence(approved)} If it believes that approval was limited, please show me where the limit was written.`] : []),
    // “ongoing: holiday, sports flags”不是一段时间，接在 for 后面读不通。
    ...(/^(ongoing|permanent|indefinite|always|continu)/i.test(t(duration)) ? ['I ask to keep displaying it.'] : t(duration) ? [`I ask to keep it ${/^(until|through|from|for|during|all|year)/i.test(t(duration)) ? '' : 'for '}${t(duration)}.`] : []),
    ...(item === 'usflag' ? ['', FLAG_FEDERAL] : []),
    '',
    `Please send me, by ${due}:`,
    '1. The exact rule the association relies on: the document, the section, its wording, and the date it was adopted.',
    '2. What size, place and period of display the rule does allow.',
    '3. How the rule has been applied to other homes with similar displays in the last 12 months.',
    ...(TREATED_ALIKE.includes(item) ? ['', 'If the concern is what a display shows, a limit that treats them all the same, on size, number, condition and how long, would settle it without the board having to judge each one.'] : []),
    '',
    `If I do not have the rule in writing by ${human(due)}, I will tell the other owners that the association could not show me the rule it relies on, and raise it at the next meeting.`,
    '',
    'Until I have this, please do not fine me or remove anything. Please reply to this email.',
    ...sign(name, home),
  ].join('\n');
}

export const TREE_WHERE = { common: 'On the common area', neighbor: "On a neighbor's lot", unsure: 'I am not sure whose land it is on', road: 'Over a road, walkway or street sign in the community' };
// 只是枝子伸过来占了院子、没说有危险也没造成损坏的（2026-12-23，idqdnt）：不替用户说“这棵树危险”，不要求请树艺师，也不提保险，只请修剪和同样执行。
const OVERHANG = /overhang|hang(s|ing)? over|reach(es|ing)? (over|into)|over (my|our) (yard|fence|lot|property)|encroach/i;
const DANGER = /dead|dying|lean|rot|crack|split|fall|fell|drop|broken|broke|unsafe|danger|hazard|roof|diseas|root|storm|power line/i;
// 枝子压在小区路上、挡住路牌（2026-12-23，1xkf3px）：多高才算够，董事会、物业和邻居各说各的，所以请消防给一个数，修树的单子照这个数开、修完量一次。
// 不替他说“违反消防法”：各地采用的高度不同，没有逐地读过。
/** @param {{ what?: string, damage?: string, hoaName?: string, name?: string, home?: string, today?: string }} a */
function treeRoadLetter({ what = '', damage = '', hoaName = '', name = '', home = '', today = fineToday() }) {
  const due = human(addDays(today, HOME_RULES_DAYS));
  return [
    head(hoaName), '',
    'I am writing about tree branches over a road, walkway or street sign in our community.',
    ...(sentence(what) ? [`What I see: ${sentence(what)}`] : []),
    ...(sentence(damage) ? [`What has happened so far: ${sentence(damage)}`] : []),
    '',
    `Please, by ${due}:`,
    '1. Tell me who is responsible for this tree and this road: the association, an owner, or the city or county.',
    '2. Tell me what height the association asks its tree company to keep clear over the road and the walkway, and whether street signs are part of the job. If no height is written down, please ask the local fire department what its trucks need and use that number.',
    '3. If the association is responsible, have the manager put that height in the work order, give me the date of the work, and have the clearance measured when it is done.',
    '4. Keep this letter and the photos in the association\'s records as notice of the condition.',
    '',
    'I am not asking for work the tree company was not hired to do, and I will not direct its crew myself. I am asking for one measured number, so that nobody has to argue about how low is too low.',
    '',
    'I am keeping dated photos. Please reply to this email.',
    ...sign(name, home),
  ].join('\n');
}
/** 问消防：只问大车过不过得去、要多高，不告状。寄给小区以外的人，不提我们。 @param {{ what?: string, name?: string, home?: string, hoaName?: string }} a */
export function treeRoadFireLetter({ what = '', name = '', home = '', hoaName = '' }) {
  return [
    'To the fire marshal or fire prevention office', '',
    `I live in a community${t(hoaName) ? ` managed by ${t(hoaName)}` : ' managed by a homeowners association'}, where tree branches hang over a road, walkway or street sign.`,
    ...(sentence(what) ? [`What I see: ${sentence(what)}`] : []),
    '',
    'Please tell me:',
    '1. What clear height and width do your trucks and ambulances need on a road like this?',
    '2. From the photos, does this place look like a problem, or would you need to come and look?',
    '3. If it needs trimming, whom should the notice go to?',
    '',
    'I would like to share your answer with the board, so that the tree company can be given an exact height. I have attached dated photos with the location.',
    ...sign(name, home),
  ].join('\n');
}
export function treeHazardLetter({ where = '', what = '', damage = '', hoaName = '', name = '', home = '', today = fineToday() }) {
  if (where === 'road') return treeRoadLetter({ what, damage, hoaName, name, home, today });
  const due = addDays(today, HOME_RULES_DAYS);
  const place = where === 'neighbor' ? "on a neighboring lot" : where === 'unsure' ? 'next to my home' : 'on the common area';
  if (OVERHANG.test(what) && !DANGER.test(`${what} ${damage}`) && !t(damage)) return [
    head(hoaName), '',
    `I am writing about a tree ${place} that grows over my lot.`,
    `What I see: ${sentence(what)}`,
    '',
    `Please, by ${human(due)}:`,
    `1. Tell me in writing who is responsible for trimming this tree${where === 'neighbor' ? ', and whether the association will ask its owner to trim it back' : ''}.`,
    '2. Tell me when it will be trimmed.',
    '3. Send me the rule the association applies to branches that cross a lot line, and confirm it is applied the same way to every owner.',
    '',
    'I am keeping dated photos. Please reply to this email.',
    ...sign(name, home),
  ].join('\n');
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
// 公共街道上的停车禁令另有“街边停车”功能，被拖走另有“拖车”功能。
export const VEHICLE_KINDS = {
  work: 'A work truck or commercial vehicle',
  rv: 'An RV or camper',
  boat: 'A boat or trailer',
  inoperable: 'A car that does not run or is unregistered',
  mistaken: 'An ordinary vehicle they call commercial, an RV or oversized',
  other: 'Another vehicle',
};
const VEH = { work: 'my work vehicle', rv: 'my RV', boat: 'my boat or trailer', inoperable: 'a vehicle of mine that the association calls inoperable', other: 'my vehicle' };
// 普通客车被当成商用车（读帖 2026-12-23，1i3q4ts）：客运面包车，行驶证和保险都写客用，没有标识和工具，董事会听证时不看材料就说是商用车，车从此停在小区外。
// 那件事办完的样子：董事会看过车和证件，按规矩的原文写下是或不是；是的话说清哪一处像商用、改掉什么就行；车在那之前照旧停。
// 不能请它“改规矩让工作用车留下”，那等于承认是工作车。规矩若写的是“看起来像商用”，董事会有判断余地，所以不说它无权，只请它说出看到了什么。
// 以后别的住户买高顶车、露营车也会碰上：请它把判断标准写下来，提前告诉每一户。
// 加州已经听证过还不改的：§5915 可以要求坐下来谈，协会不能拒绝（和罚款信同一句，读过原文）。别的州没有查，不写法条。
function mistakenVehicleLetter({ vehicle, place, why, offer, tolerated, calledAs, proof, ruled, state, hoaName, name, home, due }) {
  const called = t(calledAs) || 'a commercial vehicle';
  const asks = [
    'Have a director look at the vehicle with me, together with its title and insurance. I will make time to show them.',
    `Then decide again, in writing: is it ${called} under the rule or not? Quote the rule, with its section and the date it was adopted. If the rule goes by how a vehicle looks, name what a person sees on mine. If it goes by size, give the measurement in the rule.`,
    'If one feature is the problem, tell me which one and what change would settle it.',
    'Tell me whether other vans, pickups and SUVs of a similar size are parked in the community now, and how the board told them apart from mine.',
    `Put a short written test for "${called.replace(/^an? /i, '')}" on the agenda of the next board meeting, and send it to every home, so that owners know before they buy a vehicle.`,
    `Until the new decision, let the vehicle stay ${place || 'where it was parked'}, with no fine and no tow.`,
  ];
  return [
    head(hoaName), '',
    `The association ${ruled ? 'has decided' : 'says'} that my vehicle is ${called}. I believe that is a mistake, and I ask the board to ${ruled ? 'look at it again' : 'look at it before deciding'}.`,
    ...(t(vehicle) ? [`The vehicle: ${t(vehicle)}.`] : []),
    ...(sentence(proof) ? [`What shows it: ${sentence(proof)}`] : []),
    ...(sentence(why) ? [`Why I park it here: ${sentence(why)}`] : []),
    ...(t(tolerated) ? [`How long it has been this way: ${sentence(tolerated)}`] : []),
    '',
    `Please, by ${human(due)}:`,
    ...asks.map((x, i) => `${i + 1}. ${x}`),
    ...(ruled && state === 'California' ? ['', CA_IDR] : []),
    ...(sentence(offer) ? ['', `What I propose: ${sentence(offer)}`] : []),
    '',
    `If I have no answer by ${human(due)}, I will ask the other owners who drive vans, pickups and large SUVs to sign a request for that written test, and we will bring it to the next meeting.`,
    '',
    'Please reply to this email.',
    ...sign(name, home),
  ].join('\n');
}
// 2026-12-23（r/fuckHOA zmpdss）：有的州不许协会禁普通工作车或警车一类（work-vehicle.mjs）。用得上时先请对方撤销，
// 并请它一起告诉收到同样通知的邻居；规则怎么定义、怎么对别人执行，只在它不撤销时才要。
export function vehicleRuleLetter({ kind = '', vehicle = '', where = '', why = '', offer = '', tolerated = '', calledAs = '', proof = '', ruled = false, state = '', condo = false, hoaName = '', name = '', home = '', today = fineToday() }) {
  const due = addDays(today, HOME_RULES_DAYS);
  const place = t(where) ? `parked ${/^(in|on|at|by|next|behind|beside)\b/i.test(t(where)) ? '' : 'at '}${t(where)}` : '';
  if (kind === 'mistaken') return mistakenVehicleLetter({ vehicle, place, why, offer, tolerated, calledAs, proof, ruled, state, hoaName, name, home, due });
  const law = vehicleLawFor({ state, condo, kind, said: [t(vehicle), place, t(why)].join('. ') });
  return [
    head(hoaName), '',
    `I am writing about the association's objection to ${VEH[/** @type {keyof typeof VEH} */ (kind)] ?? VEH.other}${place ? `, ${place}` : ''}.`,
    ...(t(vehicle) ? [`The vehicle: ${t(vehicle)}.`] : []),
    ...(sentence(why) ? [`Why I park it here: ${sentence(why)}`] : []),
    ...(t(tolerated) ? [`How long it has been this way: ${t(tolerated)}.`] : []),
    ...(law ? ['', law.law] : []),
    '',
    ...(law ? [
      `Please, by ${due}:`,
      '1. Confirm in writing that the association withdraws its objection to this vehicle.',
      '2. Tell every other owner who was sent the same kind of notice, so that all of us are treated the same way.',
      '3. If the board does not agree, tell me which part of that law my vehicle falls outside, and send me the exact vehicle rule it relies on: the document, the section, its wording and the date it was adopted.',
    ] : [
      `Please send me, by ${due}:`,
      '1. The exact vehicle rule the association relies on: the document, the section, its wording, and the date it was adopted.',
      '2. How the rule defines this type of vehicle (weight, length, signage, registration or other test), and which part my vehicle is said to meet.',
      '3. How the rule has been applied to similar vehicles at other homes in the last 12 months.',
      '4. Whether the rule allows screening, a time limit, a permit or another way for the vehicle to stay.',
      // 多年没人管，换了物业突然开始罚（读帖 2026-12-23，1gabejd）：那件事最后是改规矩、改好之前先不罚。直接请董事会走这一步。
      // 不写“多年不管就等于放弃了这条规矩”：各州说法不一，没查过，规矩本身可能仍然有效。
      ...(t(tolerated) ? [
        '5. When the board decided to start enforcing this rule, and how owners were told.',
        `6. Put a change to this rule on the agenda of the next board meeting: ${kind === 'work' ? 'let a resident park at home the one vehicle their job requires, up to a size the owners agree on' : 'let a vehicle like mine stay, with the limits on size and place the owners agree on'}. If the change needs a vote of the owners, tell me the vote it needs.`,
        '7. Until that is decided, send no more notices and charge no fine for this vehicle.',
      ] : []),
    ]),
    ...(sentence(offer) ? ['', `What I propose: ${sentence(offer)}`] : []),
    '',
    law
      ? `If I do not have an answer by ${human(due)}, I will share this letter with the other owners who park work vehicles at home and raise it at the next meeting.`
      : t(tolerated) ? `If I have no answer by ${human(due)}, I will ask the other owners to sign a request for this change and raise it at the next meeting.`
      : `If I do not have the rule in writing by ${human(due)}, I will tell the other owners that the association could not show me the rule it relies on, and raise it at the next meeting.`,
    '',
    'Until I have this, please do not fine me or have the vehicle towed. Please reply to this email.',
    ...sign(name, home),
  ].join('\n');
}
