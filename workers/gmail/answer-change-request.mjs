// 董事会这一侧：答复业主的改建申请，包括先装后报的（2026-12-23，r/HOA 1u8uyhq，科罗拉多：双拼楼的业主没申请就在协会的屋顶上装了太阳能板，装完才补申请）。
// 董事会怕三件事：拆了以后漏水说不清是谁的责任；点了头等于鼓励先斩后奏；保险公司不高兴。业主装的东西可能完全合法、花了真钱，也不该动不动就拆。
// 网站原来写的是董事向自己的董事会“请求考虑一项提案”，还以业主口气向自己的董事会要保单；业主那边一个字也没收到，协议也没有。
// 这件事算完：业主和协会签好同一份协议，屋顶有一份带日期的检查报告，保险代理书面答复过，合住一个屋顶的邻居看过。
// 说不清漏水的办法不是拆，是现在就留底：今天的检查报告；以后开孔附近漏水先由装的人修，屋顶师傅书面说是别的原因就归协会。
// 协议里的数（3 英尺、5 年、60 天、30 天）是我们起草的起点，不是法定数，页面上说明可以改，并建议登记前请协会律师看一遍。
// 信里不引法条。太阳能的州法（多久不答复算批准、限制到什么程度）写在页面步骤里给董事看，出处见 change-request.mjs；协会自己的屋顶适不适用那些法各州不同，没逐州读过，照实说。
import { greeting, human } from './dates.mjs';
import { addDays, fineToday } from './fine-dispute.mjs';

export const ANSWER_DAYS = 30;
export const DECISIONS = {
  conditions: 'Yes, with conditions and a signed agreement',
  papers: 'Not yet: we need papers from the owner first',
  refuse: 'No, for reasons we can state',
  earlier: 'An old approval does not fit the rule, and other owners ask why',
};
const t = (x) => String(x || '').trim().replace(/[.\s]+$/, '');
// 放进句子中间，开头的普通词改小写；牌子名（Tesla、Trex）不动。
const mid = (x) => t(x).replace(/^(Our|My|The|An?|New|Some|Two|Three|Solar|Panels?|Fence|Deck|Patio|Shed|Awning|Doors?|Windows?|Satellite|Skylight|Wood|Wooden|Metal|Vinyl|Roof|Front|Back|Rear|Side|Outside|Exterior|Common|Garage|Balcony)\b/, (w) => w.toLowerCase());
const sentence = (x) => { const s = String(x || '').trim(); return !s ? '' : /[.!?]$/.test(s) ? s : `${s}.`; };
const daysOf = (x) => { const n = Number.parseInt(String(x ?? '').match(/\d+/)?.[0] ?? '', 10); return n >= 5 && n <= 180 ? n : ANSWER_DAYS; };
const numbered = (list) => list.map((x, i) => `${i + 1}. ${x}`);

/** 业主要在屋顶上开孔或固定东西，而屋顶由协会换或修：他说过才算（2026-12-23，r/HOA 1uba9nh 采光管；1u8uyhq 太阳能板）。 */
const ROOF_THING = /\b(?:sky ?lights?|(?:sun|solar|light) ?(?:tubes?|tunnels?)|solatubes?|solar|holes? (?:in|through) (?:the|my|our) roof|roof (?:vents?|fan|penetrations?))\b/i;
const THEIR_ROOF = /\b(?:association|hoa|board|they|condo)\b[^.!?\n]{0,60}\b(?:replac\w*|maintain\w*|own(?:s|ed)?|repairs?|insur\w*|responsible for)\b[^.!?\n]{0,40}\broofs?\b|\b(?:all|the|our) roofs?\b[^.!?\n]{0,40}\b(?:were|was|are|is) (?:replaced|maintained|owned|common|limited common)\b/i;
export const onTheirRoof = (said) => ROOF_THING.test(String(said ?? '')) && THEIR_ROOF.test(String(said ?? ''));

/** 太阳能、热水板：州法另有期限和限制，页面要提醒董事会。 */
export const aboutSolar = (x) => /\bsolar|photovoltaic|\bpv\b/i.test(String(x ?? ''));

/** 装在协会管的部位（屋顶、外墙）上时，双方要签的那一份。 */
export function changeAgreement({ change = '', place = '', unit = '', owner = '', hoaName = '', insured = false }) {
  const where = mid(place) || 'the part of the building the association maintains';
  return [
    'AGREEMENT ABOUT A CHANGE TO THE BUILDING',
    '',
    `Between ${t(hoaName) || 'the association'} ("the association") and ${t(owner) || 'the owner'}${unit ? ` of ${t(unit)}` : ''} ("the owner").`,
    '',
    ...numbered([
      `What this covers. The association allows ${mid(change) || 'the change the owner asked for'} ("the change") on ${where}, as shown in the attached plan and photos. Anything added or moved later needs a new written approval.`,
      'Who owns it. The change belongs to the owner, who keeps it safe and in good repair at the owner\'s cost. The part of the building under it still belongs to, and is maintained by, whoever maintained it before.',
      'Condition today. The attached report and dated photos by a licensed contractor show the condition of the building at and around each attachment. Both sides accept them as the record.',
      'Leaks and damage. Damage at or within 3 feet of an attachment is repaired at the owner\'s cost, unless a licensed contractor finds in writing that it has another cause. Damage with another cause is repaired as it would be without the change.',
      'When the association has to work there. The association gives the owner 60 days\' written notice, or as much as an emergency allows. The owner has the change taken down before the work and put back after it, or pays the added cost of working around it.',
      'If it is taken away for good. The owner has a licensed contractor close and seal every opening and gives the association the report and dated photos. The owner covers leaks at those places for 5 years after that.',
      `Insurance. The owner insures the change and any damage it causes, and sends the association proof each year.${insured ? ' If the association\'s insurer states in writing that part of its premium is charged because of the change, the owner pays that part.' : ''}`,
      'Later owners. The owner gives this agreement to any buyer before a sale. It is meant to bind later owners of the home, and the association may record it with the county.',
      'If we disagree. The owner and the board meet and try to settle it before either goes to court, except in an emergency.',
    ]),
    '',
    'For the association (name, title, signature, date): ______________________________',
    'Owner (name, signature, date): ______________________________',
    'Owner (name, signature, date): ______________________________',
  ].join('\n');
}

/** @param {{ decision?: string, change?: string, place?: string, owner?: string, unit?: string, received?: string, reasons?: string, wouldAccept?: string, papers?: string, days?: string, done?: boolean, shared?: boolean, nextDoor?: boolean, insured?: boolean, permit?: boolean, hoaName?: string, name?: string, role?: string, contact?: string, today?: string }} p */
export function answerChangeLetter({ decision = 'conditions', change = '', place = '', owner = '', unit = '', received = '', reasons = '', wouldAccept = '', papers = '', days = '', done = false, shared = false, nextDoor = false, insured = false, permit = false, hoaName = '', name = '', role = '', contact = '', today = fineToday() }) {
  const due = human(addDays(today, daysOf(days)));
  const what = mid(change) || 'the change to your home';
  const spot = `${place ? ` on ${mid(place)}` : ''}${unit ? ` at ${t(unit)}` : ''}`;
  const from = [name, role].filter(Boolean).join(', ');
  const plan = 'The plan or drawing, the product information, and photos.';
  const contractor = `The contractor's name, license number and certificate of liability insurance, and its written warranty${shared ? ', including the warranty against leaks where it is attached' : ''}.`;
  const cityPaper = permit ? 'A copy of the closed city or county permit and the final inspection.' : 'The city or county permit and the final inspection, or the city\'s word that none is needed.';
  const extra = String(papers || '').split(/[\n;]+/).map((x) => sentence(x)).filter(Boolean);
  const wants = [plan, contractor, cityPaper, ...extra];
  const roofCheck = `A check of the building${done ? ' now' : ' as soon as the work is finished'}: a licensed roofer or contractor acceptable to both of us looks at every place where it is attached, and gives us a short written report with dated photos. Please arrange and pay for it, and have anything it finds put right. This protects you as well: it is the record of how things were on that day.`;
  const open = [
    owner ? greeting(t(owner)) : unit ? `To the owner of ${t(unit)},` : 'Dear owner,',
    '',
    `This is the board's written answer about ${what}${spot}.${received ? ` We received your request on ${t(received).replace(/^on /i, '')}.` : ''}`,
  ];
  const close = [
    '',
    'If you see any of this differently, or one of these points costs more than it is worth, tell us in writing and we will meet with you before anything else is decided.',
    `Please reply to this email${contact ? ` or reach us at ${t(contact)}` : ''}.`,
    ...(from || hoaName ? ['', ...(from ? [from] : []), `For the Board of Directors${hoaName ? `, ${t(hoaName)}` : ''}`] : ['', 'For the Board of Directors']),
  ];
  // 2026-12-23（r/HOA v8rc3x，加州：前会长 2015 年批给自己一个锈色信箱，规定只准黑色；她在任时一直催别家刷黑，现在大家来问她凭什么）。
  // 撤回十一年前的批准，等于告诉每一户批准不算数，也容易打官司；放着不管，规定就没人信了。
  // 中间有路：批准留着，下一次重刷或更换时照规定来，写进记录；再给所有人一封同样的说法，谁有旧批准都一样，董事也一样。先客气地问一句肯不肯现在就刷。
  if (decision === 'earlier') {
    return [
      owner ? greeting(t(owner)) : unit ? `To the owner of ${t(unit)},` : 'Dear owner,', '',
      `The association approved ${what}${spot}${received ? ` (${t(received).replace(/^on /i, '')})` : ''}. The rule asks for something else, and owners have asked the board why. The board wants one answer that is the same for every home.`, '',
      'What the board has decided:',
      ...numbered([
        'The approval stands. You are not in violation, and nothing will be charged.',
        'It covers what is there today. When it is next repainted or replaced, it will follow the rule in force then.',
        'The board will note this in the records and tell a buyer of your home if asked.',
      ]), '',
      `If you are willing to change it sooner${wouldAccept ? ` (${mid(wouldAccept)})` : ''}, thank you. It would settle the question for everyone. That is your choice.`,
      `If the approval says something other than this, please send us your copy by ${due}.`,
      ...close,
    ].join('\n');
  }
  if (decision === 'refuse') {
    return [
      ...open, '',
      'The board cannot approve it as it stands. The reason:',
      sentence(reasons) || 'The reason will be sent to you in writing, with the rule it rests on, before this answer is final.',
      '',
      wouldAccept ? `What would make it acceptable: ${sentence(wouldAccept)}` : 'If there is another place, size, material or way of doing it that would work for you, send it to us and the board will look at it afresh.',
      ...(done ? ['', `Because it is already in place, please do not take anything down yet. By ${due}, tell us whether you want to propose a change to it or meet with the board. Nothing will be charged or removed before you have been heard.`] : []),
      ...close,
    ].join('\n');
  }
  if (decision === 'papers') {
    return [
      ...open, '',
      `The board has not refused it. We are returning it to you because we cannot decide without these. Please send them by ${due}:`,
      ...numbered(wants),
      '',
      'The board will answer in writing once we have them, and will tell you if anything else is missing.',
      ...(done ? ['Because it is already in place, please add nothing to it until then.'] : []),
      ...close,
    ].join('\n');
  }
  const conditions = [
    ...(shared ? [roofCheck] : []),
    `These papers: ${wants.map((x) => x.replace(/[.\s]+$/, '').replace(/^(The|A)\b/, (w) => w.toLowerCase())).join('; ')}.`,
    ...(shared ? [
      'Proof that your own insurance covers it and any damage it causes.',
      'Your signature on the agreement below. It says who repairs what, so that neither of us has to argue about a leak years from now.',
      ...(nextDoor ? ['The owner of the home that shares this part of the building will get a copy of this letter, the report and the agreement, and can send us comments before the board signs.'] : []),
    ] : ['You keep it in good repair, and put right any damage it causes to shared property or to a neighbor.']),
  ];
  return [
    ...open, '',
    done
      ? `It was put up before the board had answered. The board is not asking you to take it down. It can stay if these points are settled by ${due}:`
      : `The board approves it on these conditions${shared ? '. Please do not start until the agreement is signed' : ''}:`,
    ...numbered(conditions),
    '',
    `This approval is for this change only. ${done ? 'It does not mean that work may be done first and approved afterwards: every owner is asked to apply before work starts, and a later request, before or after the work, will be held to the same conditions.' : 'A later request of the same kind will be held to the same conditions.'}`,
    ...(done ? [`Until the points above are settled, the change is not approved. If they are still open after ${due}, the board will put it on the agenda of its next meeting and invite you to be heard before it decides anything.`] : []),
    ...close,
    ...(nextDoor && shared ? ['Copy: the owner of the home that shares this part of the building'] : []),
    ...(shared ? ['', '---', '', changeAgreement({ change, place, unit, owner, hoaName, insured })] : []),
  ].join('\n');
}

/** 旧批准跟规定不合：给每一户的同一句话。不点名。 */
export function earlierApprovalNotice({ change = '', hoaName = '', name = '', role = '' }) {
  const from = [name, role].filter(Boolean).join(', ');
  return [
    hoaName ? `To every home in ${t(hoaName)}` : 'To every home', '',
    `Some of you have asked why ${mid(change) || 'one home'} does not follow the rule. The board looked at it, and this is the answer for every home, including the directors' homes.`, '',
    ...numbered([
      'If the association approved something in writing, that approval counts, even when the rule asks for something else. The home may keep it until it is next repainted or replaced. Then it follows the rule.',
      'If you have an approval like that, send us a copy so that it is in the records.',
      'New requests are decided by the rule as it is written. The board will not approve an exception without giving the reason in the minutes.',
      'If you think the rule itself is too narrow, tell us. We can put a change on the agenda, and it would apply to everyone.',
    ]), '',
    'Please do not write to a neighbor about this. Write to the board.', '',
    ...(from ? [from] : []), `For the Board of Directors${hoaName ? `, ${t(hoaName)}` : ''}`,
  ].join('\n');
}

/** 写给协会保险代理的第二封：先问清楚，不点业主的名，也不当成报损。 */
export function changeInsurerLetter({ change = '', place = '', done = false, hoaName = '', name = '', role = '', today = fineToday() }) {
  const due = human(addDays(today, 14));
  const from = [name, role].filter(Boolean).join(', ');
  return [
    'To the association\'s insurance agent',
    '',
    `${hoaName ? `I am writing for ${t(hoaName)}.` : 'I am writing for our homeowners association.'} An owner ${done ? 'has put' : 'has asked to put'} ${mid(change) || 'an addition'}${place ? ` on ${mid(place)}` : ''}, on a building the association insures. This is a question, not a claim.`,
    '',
    `Before the board signs an agreement with the owner, please answer in writing by ${due}:`,
    '1. Does the association\'s policy allow this, and does the insurer need to be told? If so, please tell it and send me a copy.',
    '2. If the addition causes a leak, a fire or an injury, what does the association\'s policy cover, and what should the owner\'s own policy cover, with what limits?',
    '3. Will it change the premium, the deductible or the renewal? If so, by how much, in writing, so that the cost can go to the right party.',
    '4. What does the insurer want to see: an inspection, the permit, the contractor\'s certificate, a particular kind of equipment?',
    '5. Is there wording you want in the agreement with the owner?',
    '',
    'Please reply to this email.',
    '',
    ...(from ? [from] : []),
    `For the Board of Directors${hoaName ? `, ${t(hoaName)}` : ''}`,
  ].join('\n');
}

/** 董事在说：某位业主装了、改了、申请了什么，董事会不知道怎么答复。业主说自己家的不算。 */
const ON_BOARD = /\b(?:I(?:'m| am) (?:(?:a|an|the|also|new|currently|now) ){0,3}(?:on (?:the|our|my|an?) (?:[\w-]+ ){0,3}board|(?:board|hoa) (?:member|president|secretary|treasurer)|president|director)|we(?:'re| are) (?:an? |the )?(?:new |small |volunteer )*board|I (?:sit|serve) on (?:the|our|my) (?:[\w-]+ ){0,2}board|the board is (?:struggling|trying|deciding|unsure)|as (?:the |a )?board (?:member|president))\b/i;
const OWNER_DID = /\b(?:an?|one|another|this|the|our) (?:home ?owner|owner|resident|neighbou?r|unit owner|member|couple)\b[^.!?\n]{0,60}\b(?:installed|put (?:up|in|on)|built|added|had .{1,40}(?:installed|put|built|added)|replaced|asked (?:us )?(?:to|for)|applied|wants to|submitted|requested|is asking)\b/i;
const CHANGE = /\b(?:solar|panels?|fence|deck|patio|shed|awning|door|windows?|satellite|dish|antenna|charger|skylight|sun ?room|pergola|gazebo|addition|ramp|paint(?:ed)?|roof|siding|mini[- ]split|air condition\w*|heat pump|generator|hot tub|pool|landscap\w*|turf|driveway|screen enclosure|gutters?|request form|architectural|ACC|ARC)\b/i;
export function boardAnswersChange(said) {
  const s = String(said ?? '');
  if (!ON_BOARD.test(s)) return false;
  return s.split(/(?<=[.!?])\s+|\n+/).some((x) => OWNER_DID.test(x) && CHANGE.test(x));
}
