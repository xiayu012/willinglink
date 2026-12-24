// “回应一封违规通知或警告”（2026-12-18，车轮：拿这个功能的说明先碾一遍，最像的 900 个帖子里完全办成 273 个，其中 185 个没有别的功能管）。
// 罚款异议（fine-dispute）只在有听证法律的州可用、针对已经开出的罚款；这个功能任何州都能用，针对通知、警告、指控本身：
// 业主书面回应：请对方给出依据的具体条款、证据（照片、日期、谁看到的）、到底要改什么和期限；写下自己的说法；
// 请对方撤销或在答复前不再处理。不替业主说“我没违规”；信不留 [方括号]，没填的整句省掉。
// 法条：只点出该州“罚款前通知与听证”那条法的名字（来自 fine-dispute-states.mjs 已逐州核对的表，HOA 和公寓分开），不展开、不下结论；表里没有法的州不提法律。
// 读帖 2026-12-19（1q5ch63 去问外墙朽木、反收到违规；1tllh0y 协会的承包商撞坏围栏、罚业主；1twtgmt 公共地的杂草蔓延过来、罚业主）：该协会管的事开到了业主头上。
// 读帖 2026-12-19：买房时就这样了（102txeb 说缺一棵从来没有的树；109j817 屋顶是上任业主 2018 年换的；16jes0j 围墙 16 年前就这样；1f86ws5 卫星锅；1bzcog3 露台）。
//   不说“所以我不用管”：很多章程写明后来的业主也要负责，各州说法也不同。只请协会查自己的档案、说清第一次发现的时间，再请它保留原状或等下次更换时再改。
// 读帖 2026-12-19：协会批过又说违规（10qzvel 按批准的色样刷了又要重刷；1bqg4hd 颜色；16b5y8c 说批准信发错了；szssxn 围栏；bqoatn 批准后三天开违规）。
//   请对方指出做的和批的哪里不一样；指不出来就撤销。
// 读帖 2026-12-19：认错人或认错房（1403kig 家里没狗，说他家狗吵；15018oo 别人扔的沙发，账记到他头上；133yas7 承包商放的路障；102txeb 从没有过的树）。
//   业主没法证明“不是我”，所以请对方说清凭什么认定是这一户，并留住那天的录像；不替他指认邻居。
// 读帖 2026-12-23（1fw6dvl：遛狗失控咬了邻居的狗，兽医费赔了；协会叫他来听证，他讲完才被告知说的是另一家的投诉，对方承认没有证据）：
//   听证前没说清是哪件事，他就没法答。请对方写明是哪一次、把录像给他看、再给一次说话的机会；没有就别定。
//   协会要管失控的狗，这是正当的。所以另给一栏写“以后怎么防”：董事会要的是别再发生，能答上这个，多半就能结案。
// 读帖 2026-12-23（1vgesik：前任业主 2017 年报批、批准、装好的围栏，新业主搬来当月就收到“你没申请就装了”；两次听证都叫拆，又叫他补交申请，再驳回）：
//   “批准过”和“买来就这样”是同一件事的两半，原来只能选一个。合起来写：批给前任、我买来时就在、不是我装的。
//   协会让他补申请，不等于他承认没批过；补的那份被驳回，也不能当成把老批准收回。
//   董事会真在意的可能是材料或旧了：请它说出来，等下次更换时照新标准做。双方都有台阶，内部协商那天就能签字结案。
// 读帖 2026-12-23（1k5o19i，北卡联排：协会请人上了屋顶，说有八片瓦坏了，要整个屋顶换新，叫她向自己的保险理赔，又说不出损坏是哪天的）：
//   协会要求把屋顶修好是正当的，也可能整片确实到了年限。争的只有“修坏的那几片够不够”，这要靠报告和一位内行的书面意见，不靠喊。
//   所以信里先答应修坏的，要报告和“必须整个换”的条款；第二封请业主自己找的承包商写意见；几家同样被要求的，一起问、一起要价。
//   保险理赔是业主自己的事：日期和原因没人说得出，就不能替她编一个。不说协会在骗保，也不引保险欺诈的法条。
// 读帖 2026-12-23（1vgesik：前任业主 2017 年报批、批准、装好的围栏，新业主搬来当月就收到“你没申请就装了”；两次听证都叫拆，又叫他补交申请，再驳回）：
//   “批准过”和“买来就这样”是同一件事的两半，原来只能选一个。合起来写：批给前任、我买来时就在、不是我装的。
//   协会让他补申请，不等于他承认没批过；补的那份被驳回，也不能当成把老批准收回。
//   董事会真在意的可能是材料或旧了：请它说出来，等下次更换时照新标准做。双方都有台阶，内部协商那天就能签字结案。
import { renterFineLines } from './renter-law.mjs';
import { APPROVAL } from './situations.mjs';
import { human } from './dates.mjs';
import { addDays, fineToday } from './fine-dispute.mjs';
import { noiseAsks } from './noise-accused.mjs';
import { fineRule } from './fine-dispute-states.mjs';
import { VIOLATION_AZ, VIOLATION_AZ_CONDO } from './law-notes.mjs';
import { curedLines } from './cured-first.mjs';
import { feeLines } from './fee-before-hearing.mjs';
import { ruleFilingLines } from './rules-recorded.mjs';
import { cameraLines } from './security-camera.mjs';
import { vehicleLawLines } from './work-vehicle.mjs';
import { streetLines } from './street-authority.mjs';
import { enforcementLines } from './enforcement-standard.mjs';
import { unprovenParts } from './unproven-notices.mjs';
import { sinceAsk, sinceSay, tooLateLines } from './too-late.mjs';

export const VIOLATION_DAYS = 14;
export const VIOLATION_STANCES = {
  unclear: 'The notice does not say clearly what I did or what to fix',
  disagree: 'I do not think I broke the rule',
  notme: 'It was not me or anyone in my home',
  fixed: 'I already fixed it',
  time: 'I will fix it and need a clear deadline',
  theirs: 'It is the association\'s to maintain, or its contractor caused it',
  before: 'It was already like this when I bought the home',
  approved: 'The association approved it',
  bigger: 'They want all of it replaced, and I think a repair may be enough',
};
const SIDE = {
  unclear: 'The notice does not tell me clearly what the violation is or what I am expected to do.',
  disagree: 'I do not believe I have broken a rule.',
  notme: 'This was not me or anyone in my home.',
  fixed: 'The matter in the notice has already been corrected.',
  theirs: 'I believe what the notice describes is the association\'s to maintain, or was caused by its contractor or by the common area.',
  before: 'It was already like this when I bought the home. I did not make this change.',
  approved: 'The association approved this.',
  bigger: 'The association wants all of it replaced. I am willing to repair what is actually damaged.',
  time: 'I intend to correct this and need to know exactly what is required and by when.',
};
const t = (/** @type {unknown} */ x) => String(x ?? '').trim().replace(/\s+/g, ' ').replace(/[.\s]+$/, '');
// 放进句子中间：开头的普通词改小写，I 和名字不动。
const low = (/** @type {string} */ x) => x.replace(/^(The|My|Our|A|An|Only|He|She|They|We|No|From|Always|After|When)\b/, (w) => w.toLowerCase());
const sentence = (s) => { const t = String(s ?? '').trim().replace(/\s+/g, ' '); return t ? (/[.!?]$/.test(t) ? t : `${t}.`) : ''; };

/** 通知本身有毛病的三种情况，跟业主站哪一边无关：
 *  inside（2026-12-23，r/fuckHOA 7x6sha：公寓落地窗，屋里亮蓝紫色的灯，说改变了大楼外观）：规定管的是外墙，要的是把字指出来。
 *    但晚上整面窗发蓝光，邻居不舒服也是真的，所以问清是亮度、颜色还是时间，拉帘子或调暗能不能算完。不引公寓室内装修的法条：引了等于承认换灯泡是改造。
 *  vendor（awqqha：说要重刷外墙，信里夹着当地装修公司的优惠券）：只问能不能自己挑人、有没有利益关系，不说谁拿了好处。
 *  unclear（awqqha：“外观材料、颜色、维护、整体美观”一口气全写上）：说不清就请他当面指，或在照片上圈出来；也许只是灰，冲一冲就好。 */
export function noticeAsks({ stance = '', inside = false, vendor = false, restore = false, loose = false, defer = '', likeKind = false, toldOk = '', anyOk = false }) {
  return [
    // 2026-12-23（r/HOA vta8ml：屋顶补了两小块，同样的瓦，协会说凡是外面的修理都算改造，要先批）：只问哪几个字这么写；真要批，这封就当补交，不另开一轮。
    ...(likeKind ? ['The words that make a repair in the same material and color an improvement that needs approval. If there are none, please close the notice in writing.', 'If the board does want an application for this, please treat this letter and the attached photos as one, and tell me which repairs need one in future.'] : []),
    // 2026-12-23（r/fuckHOA wpfvkl，旧金山公寓：锁卡了，问过大楼主管，说可以换智能锁；换好以后管理处说门是公共部分，要换回去）：主管的一句话不等于批准，
    // 但他是照着做的。门既然归协会，旧锁坏了本来也归它修。请它给一个两边都行的收场：里面留新锁，外面的把手跟别家一样。
    ...(t(toldOk) ? ['Whether the board will take into account that I asked first and did what I was told. Please ask the person I spoke with.', 'What would make it match from the outside, such as the same handle, plate or color, so that the working part can stay. If it belongs to the association, tell me who repairs the original, who pays, and by when.'] : []),
    // 2026-12-23（r/fuckHOA teef2o：棚子颜色开了三次单，没人说过什么颜色可以）。
    ...(anyOk ? ['One color or product you would accept today. I will use it. Please count my time to finish from the day you tell me, and put any fine on hold until then.'] : []),
    // 2026-12-23（r/HOA pgtfsv，佐治亚：冰雹后换了屋顶，颜色照邻居配的，不知道要指定的牌子；换一次一万五，正在离婚、准备卖房）：标准守得住，钱也不用现在白花一遍。
    ...(t(defer) ? [`Whether it may stay until ${low(t(defer))}, with no fine meanwhile. I will sign that the next one will meet the standard, and that this is not a precedent for other homes.`, 'What a person standing on the street would see that is different. If a smaller step would settle it, tell me what it is.'] : []),
    // 2026-12-23（r/HOA i8p1g9，加州联排：花盆里插木杆挂灯串，什么都没钉在墙上，用了两年，物业只会说“建筑改动要批”）：请它答为什么算建筑，再问高度和时间能不能谈。
    ...(loose ? ['Why something that stands on its own and is attached to nothing is a change to the building: the words the board relies on, and whether the same is asked of other things people put out and take in, such as umbrellas, planters and furniture.', 'If the concern is the height, the look or light at night, what limit would settle it, so that I can keep it within that.'] : []),
    // 2026-12-23（r/HOA cxz3bt，拉斯维加斯：买来就有的木栅栏要拆，还要另砌一堵墙“恢复原设计”，限十四天）：拆和砌是两件事，砌墙要看得到原图。
    ...(restore ? ['The original plan or photo that shows what stood there, and the provision that makes me build it. Please treat that apart from what the notice asks me to remove, and set no deadline for building until the committee has approved a plan.'] : []),
    ...(stance === 'unclear' ? ['The exact spot and what is wrong with it, marked on a dated photo, or someone to walk around the home with me and point it out. If cleaning or a small repair would settle it, tell me that first.'] : []),
    ...(inside ? [
      'The words in the governing documents that cover something inside my home that can only be seen through a window, and how the same rule is applied to other homes (curtains, lamps, holiday lights, a television).',
      'What the concern is: the brightness, the color or the hours. Tell me whether shades closed after a set hour, or a dimmer setting, would settle it.',
    ] : []),
    ...(vendor ? ['Confirmation that I may choose my own contractor or do the work myself, and whether the association, a director, the manager or a relative of theirs gets anything from the companies named in your letter.'] : []),
  ];
}

/** 结过案又翻出来，说的还换成了另一件事（2026-12-23，r/HOA 1xmduss，佛州：四月说绿植没报批，五月标成“已解决”，十月又发第二次通知，
 *  接着说油漆不对、已表决罚款、要转律师，全挂在同一张绿植通知底下）。她不是不肯改，是不知道要改哪一件。
 *  请对方一件一件分开：原来那件怎么结的、为什么重开、缺什么材料；另一件要有它自己的通知和答复机会。不说油漆批没批过，也不替她认。
 *  通知（这里）和罚款（defs/fine-dispute.ts）两封信共用。 */
export function reopenedParts({ resolvedOn = '', nowAbout = '' }) {
  const [r, n] = [t(resolvedOn).replace(/^(in|on) /i, ''), t(nowAbout)];
  const known = /\d/.test(r) || /^(?:early |late |mid-?)?(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*$/i.test(r);
  return {
    say: [
      ...(r ? [`The association marked this matter resolved${known ? ` ${/\d{1,2}(?:st|nd|rd|th)?(?:,? \d{4})?$/.test(r) && !/^[a-z]+ \d{4}$/i.test(r) ? 'on' : 'in'} ${r}` : ''} and later opened it again.`] : []),
      ...(n ? [`Under the same notice I am now being told about something else: ${n}.`] : []),
    ],
    asks: [
      ...(r ? ['Why a matter marked resolved was opened again, who decided that and when, and what changed.', 'The written decision on my application, and each request for more information with its date. If something is missing, list all of it in one reply, and I will send it.'] : []),
      ...(n ? ['Which matter is open today. If there are two, please keep them apart: for the second one, its own notice with the rule, a dated photo, what to change and by when, and a chance to answer before any fine.'] : []),
    ],
  };
}

// “买房时就这样”这一类，信里固定有一句（加“哪年买的”）。他自己的说法里整句只是再说一遍的，不再写第二遍（2026-12-24 邮件实测）。
// 只删整句没有别的内容的；带别的事实（谁装的、什么颜色、哪年不一样）的照留。
const WHEN_BOUGHT = String.raw`(?:when|before) (?:i|we) (?:bought|purchased|moved in(?:to)?)(?: (?:it|(?:the|my|our|this) (?:house|home|unit|place|condo|townhouse|property)))?(?: (?:in|on) (?:[a-z]+\.? )?\d{4})?`;
const THERE = String.raw`(?:it|they|(?:the|this|that|my) (?:[\w'’-]+ ){0,3}[\w'’-]+) (?:was|were) (?:already )?(?:there|here|like this|like that|that way|this way|in place|installed|built|up)(?: already)?`;
const NOT_ME = String.raw`(?:i|we) (?:did not|didn['’]t|never) (?:make|made|change[d]?|buil[dt]|put|install(?:ed)?)(?: (?:it|this|that)(?: change| up| there)?| any changes?| the change)?`;
const RETOLD = [`${THERE},? ${WHEN_BOUGHT}(?:,? (?:and )?${NOT_ME})?`, `${WHEN_BOUGHT},? ${THERE}`, NOT_ME].map((x) => new RegExp(`^${x}[.!]*$`, 'i'));
const years = (/** @type {string} */ x) => x.match(/\b(?:19|20)\d\d\b/g) ?? [];
/** @param {{ stance?: string, bought?: unknown, side?: unknown, since?: unknown }} p */
export function unretold({ stance = '', bought = '', side = '', since = '' }) {
  const [b, s, n] = [t(bought), t(side) ? String(side).trim() : '', t(since)];
  if (stance !== 'before') return { side: s, since: n };
  const known = years(b);
  return {
    side: s.split(/(?<=[.!?])\s+/).filter((x) => !(RETOLD.some((r) => r.test(x.trim())) && years(x).every((y) => known.includes(y)))).join(' '),
    // “从 2021 年起就这样”和“2021 年买的”是一回事。
    since: /^(?:since )?(?:19|20)\d\d$/i.test(n) && known.includes(years(n)[0]) ? '' : n,
  };
}

/** 业主的说法，和这种说法该多问的事。通知（这里）和罚款（defs/fine-dispute.ts）两封信共用，只写这一处。 */
export function stanceParts({ stance = '', bought = '', approvedOn = '', claim = false, others = '', earlierOwner = false, reapplied = false, ordered = false, deemed = false }) {
  const when = (/** @type {string} */ x) => t(x).replace(/^(in|on) /i, '');
  const at = (/** @type {string} */ x) => `${/^(?:[a-z]+\.?,? )?\d{4}$/i.test(when(x)) ? 'in' : 'on'} ${when(x)}`;
  const passed = stance === 'approved' && earlierOwner;
  // 2026-12-23（r/HOA y8na6x，得州：章程写四十五天不书面答复就算批准；刷到一半物业打电话说早就拒了，他没有收到过）：
  // 没有人批过，写“协会批准了”就是假话。照实说没有收到答复、按哪一条算批准；球在协会：要是答过，拿出哪天、怎么寄的。
  const lapsed = stance === 'approved' && deemed && !passed;
  const say = lapsed ? 'I asked for approval first and received no answer in the time our documents allow. They say that a request not answered in time counts as approved.' : passed ? 'The association approved this for an earlier owner. It was already in place when I bought the home, and I did not put it up.' : SIDE[/** @type {keyof typeof SIDE} */ (stance)];
  const asks = /** @type {Record<string, string[]>} */ ({
    theirs: ['The provision of the governing documents that makes this my responsibility. If it is the association\'s, please withdraw the notice and tell me when the association will fix it.'],
    notme: ['How this was connected to my home. Please keep any video or photos from that date. If nothing shows it was my home, please withdraw the notice in writing and remove any charge for it.'],
    before: [
      'What your file for this address shows: any approval or notice from before I owned it, when the association first noticed this, and whether it was listed in the papers the association gave for the sale.',
      'Whether the board will leave it as it is, or let it be changed when it next needs replacing. If not, the provision that makes a new owner responsible for it.',
    ],
    bigger: [
      'The inspection report for my home: photos with each damaged spot marked, the date, the inspector\'s name, license and company, and whether that company would be paid to do the replacement.',
      'Whether the board accepts a repair of the damaged spots by a licensed contractor. I am asking one for a written opinion and will send it to you. If the board thinks a repair is not enough, what in the report shows that.',
      ...(claim ? ['The date and the cause of the damage, and what shows them, if the board believes insurance should pay. My insurer will ask me for both, and I can only report what I know.'] : []),
      ...(t(others) ? [`A meeting with the inspector for every home that got this request (${t(others)}) before any deadline, and prices from at least two companies for these homes together, for repair and for replacement.`] : []),
    ],
    approved: ['Exactly how what was done differs from what was approved. If it does not differ, please withdraw the notice in writing and remove any charge for it. If the board believes it can take the approval back, the provision it relies on.'],
  });
  return {
    say: [
      ...(say ? [say] : []),
      ...((stance === 'before' || passed) && t(bought) ? [`I bought it ${at(bought)}.`] : []),
      ...(stance === 'approved' && !lapsed && t(approvedOn) ? [APPROVAL.dated(when(approvedOn))] : []),
      ...(passed && reapplied ? ['I filed a new application only because the association asked me to. I did not mean by it that the first approval was missing or had ended.'] : []),
    ],
    asks: [
      ...(lapsed ? [
        'The date you received my request, and the last day for an answer under our documents.',
        'If the association answered before that day, a copy of the answer and what shows when and how it was sent to me. If it did not, please confirm in writing that the request counts as approved, and withdraw the notice and any charge for it.',
        'If something about the work itself is a real problem, what it is. I will meet with the board to work it out.',
      ] : passed ? asks.approved.map((x) => x.replace(/can take the approval back, /, 'can take the approval back, or that it ended when the home was sold, ')) : asks[stance] ?? []),
      ...(passed ? [
        'Correct the record for this address: it should not say that I made this change without permission.',
        ...(ordered ? ['Put the order to remove it on hold, and put it back before the board together with the earlier approval. Tell me whether the board had that approval in front of it when it decided.'] : []),
        ...(reapplied ? ['The written reasons for denying the new application.'] : []),
        'If what concerns the board is the material or the condition, tell me which. I am willing to talk about repairs now, and about meeting the current standard when it next needs replacing.',
      ] : []),
    ],
  };
}

// 一张通知列了好几件，业主认几件、不认几件（2026-12-23，r/fuckHOA inrqty：沙袋已修、拴狗愿意改，喂野生动物和烟头不是她家的；网站却替她写“我没有违反规定”）。
// 他自己的说法里已经认了一部分，就不再写那句总的否认，前后矛盾会让整封信不可信。
const PARTLY = /\b(?:(?:I|we)(?:['’]ve| have|['’]ll| will)?(?: already| now| since)? (?:fixed|corrected|replaced|repaired|removed|cleaned|moved|comply|follow|stop)|(?:has|have) been (?:fixed|corrected|replaced|removed)|will (?:comply|follow|stop))\b/i;
const fineOf = (x) => { const m = String(x ?? '').replace(/,/g, '').match(/\d+(?:\.\d{2})?/); return m && Number(m[0]) > 0 ? `$${Number(m[0]).toLocaleString('en-US')}` : ''; };

/** 批准是给前任业主的；补交过申请；已经叫他拆（1vgesik）。只认他说得清楚的。 */
export function earlierApproval(said) {
  const x = String(said ?? '');
  const who = '(?:previous|prior|former|last|earlier|original) (?:home)?owners?';
  if (!new RegExp(`\\b${who}\\b[^.!?\\n]{0,80}\\b(?:appl\\w+|approv\\w+|permission)\\b|\\b(?:appl\\w+|approv\\w+|permission)\\b[^.!?\\n]{0,60}\\b${who}\\b`, 'i').test(x)
    || !/\bapproved\b|\bapproval (?:letter|from|in|dated|for)\b/i.test(x)
    || /\b(?:never|not|wasn['’]t|without|no)\b[^.!?\n]{0,40}\b(?:approv\w*|permission)\b[^.!?\n]{0,40}\b(?:previous|prior|former|last|earlier|original) (?:home)?owner|\b(?:previous|prior|former|last|earlier|original) (?:home)?owners?\b[^.!?\n]{0,40}\b(?:never|not|didn['’]t|without)\b/i.test(x)) return null;
  return {
    reapplied: /\b(?:asked|told|made|required|had) (?:me )?to (?:submit|file|send|fill|apply|reapply)\b[^.!?\n]{0,60}|\bmy (?:new )?application was denied\b/i.test(x) && /\bappl(?:y|ication|ied)\b/i.test(x),
    ordered: /\b(?:told|ordered|asked|required|said)\b[^.!?\n]{0,30}\b(?:remove|take (?:it|the \w+) down|tear)\b/i.test(x),
  };
}

/** 他说已经开出来的罚款是多少（“a $50 fine”“fined me $50”）；威胁要罚的不算。 */
export function finedAmount(said) {
  const x = String(said ?? '');
  const m = x.match(/\bfined (?:me|us) (?:another )?\$\s?([\d,]+(?:\.\d{2})?)/i) ?? x.match(/(?<!\b(?:threaten|could|may|might|will|would|if|or)\b[^.!?\n]{0,60})\ba \$\s?([\d,]+(?:\.\d{2})?) fine\b/i);
  return m ? m[1] : '';
}

/** 过户更近时，答复日期提前到过户前五个工作日左右；看不懂的日期就照平常 14 天。 */
function dueBefore(/** @type {string} */ closing, /** @type {string} */ today) {
  const usual = addDays(today, VIOLATION_DAYS);
  const said = t(closing).replace(/(\d)(st|nd|rd|th)\b/gi, '$1');
  if (!/^(on )?[a-z]+\.? \d{1,2}(,? \d{4})?$/i.test(said)) return usual;
  const at = (/** @type {string} */ x) => { const d = new Date(`${x} UTC`); return Number.isNaN(d.getTime()) ? '' : d.toISOString().slice(0, 10); };
  const plain = said.replace(/^on /i, '');
  const year = Number(today.slice(0, 4));
  let day = at(/\d{4}$/.test(plain) ? plain : `${plain}, ${year}`);
  if (day && day < today && !/\d{4}$/.test(plain)) day = at(`${plain}, ${year + 1}`);
  const before = day ? addDays(day, -7) : '';
  return before && before > today && before < usual ? before : usual;
}

export const childRule = (said = '') => /\b(children|kids?)\b.{0,60}\b(play|playing|ride|riding|swim|swimming|use|allowed|back ?yard)\b|\b(play|playing)\b.{0,60}\b(children|kids?)\b/i.test(said);

export function violationResponseLetter({ fine = '', stance = '', about = '', since = '', noticeDate = '', side = '', bought = '', approvedOn = '', heard = false, knowsNeighbor = false, claim = false, others = '', earlierOwner = false, reapplied = false, ordered = false, deemed = false, resolvedOn = '', nowAbout = '', inside = false, vendor = false, restore = false, loose = false, defer = '', likeKind = false, toldOk = '', anyOk = false, allows = '', complaints = false, closedOff = false, enters = false, plan = '', closing = '', hold = true, state = '', condo = false, hoaName = '', name = '', home = '', renter = false, today = fineToday() }) {
  const due = human(dueBefore(closing, today));
  const c = t(closing);
  const [a, s] = [String(about ?? '').trim().replace(/\s+/g, ' ').replace(/[.\s]+$/, ''), sentence(side)];
  const d = String(noticeDate ?? '').trim().replace(/[.\s]+$/, '');
  const fixed = stance === 'fixed';
  // 早就在那里的东西（too-late.mjs）。已经改好、答应改的，不再争期限；买来就这样的，至少从买房那天算起。
  const old = fixed || stance === 'time' ? '' : t(since) || (stance === 'before' ? t(bought) : '');
  const holds = stance !== 'approved' && /\b(I|we) (hold|have|keep|still have) [^.]{0,60}(certificate of compliance|written approval|approval (letter|email))/i.test(s);
  const partly = stance === 'disagree' && PARTLY.test(s);
  const amount = fineOf(fine);
  // 他认了、也说了会做，没有罚款、没有别的争点（2026-12-23，153dcfd 外墙要冲洗）：再要证据、要听证、要登记日期，只会把一件小事拖长。
  // 问清截止日、按时做完不罚、做完书面结案就够；还要一条依据，因为连排屋的外墙有时归协会管。
  const agreed = stance === 'time' && !amount && !c && !heard && !t(resolvedOn) && !t(nowAbout) && !inside && !vendor && !t(defer) && !likeKind && !t(toldOk) && !anyOk && !t(allows) && /\b(I|we)('ll| will| agree| plan to| am going to| intend to| accept)\b/i.test(s) && !/\b(disagree|not fair|unfair|will not|won't|do(n't| not) agree)\b/i.test(s);
  if (agreed) return [
    hoaName ? `To the Board of Directors and the manager, ${hoaName}` : 'To the Board of Directors and the manager',
    '',
    `I am replying to the notice${d ? ` dated ${d}` : ' I received'}${a ? ` about ${a}` : ''}.`,
    s,
    ...(t(plan) ? [`${sentence(plan)}`] : []),
    '',
    `Please tell me, by ${due}:`,
    '1. The date by which it has to be done, and that there is no fine if it is done by then.',
    '2. Which section of the governing documents makes this the owner\'s job, and its wording.',
    '3. That you will close the notice in writing once I send you dated photos.',
    ...curedLines(state, condo),
    '',
    'Please reply to this email so that we both have a record.',
    ...([name, home].filter(Boolean).length ? ['', ...[name, home].filter(Boolean)] : []),
  ].join('\n');
  const mine = stanceParts({ stance: partly ? '' : stance, bought, approvedOn, claim, others, earlierOwner, reapplied, ordered, deemed });
  const again = reopenedParts({ resolvedOn, nowAbout });
  const once = unretold({ stance: partly ? '' : stance, bought, side: s, since });
  const bigger = stance === 'bigger';
  // 一投诉就发通知、从不核实（unproven-notices.mjs）：不问是谁说的，问谁去看过、站在哪里看的。
  const unproven = complaints && !bigger ? unprovenParts({ about: `${a}. ${s}`, closedOff, entered: enters }) : null;
  const rule = state ? fineRule(state, condo ? 'condo' : 'hoa') : null;
  const law = rule && !rule.none && rule.law ? rule.law : '';
  return [
    hoaName ? `To the Board of Directors and the manager, ${hoaName}` : 'To the Board of Directors and the manager',
    '',
    bigger ? `I am replying to the association's request${d ? ` dated ${d}` : ''}${a ? ` about ${a}` : ' that I replace part of my home'}.` : unproven ? `I am replying to the violation notices${a ? ` about ${a}` : ''} that the association keeps sending me${d ? `, most recently on ${d}` : ''}. They follow complaints, and I have not been shown that anyone checked them.` : `I am replying to the violation notice${d ? ` dated ${d}` : ' I received'}${a ? ` about ${a}` : ''}.`,
    ...mine.say,
    ...again.say,
    ...(t(allows) ? [`This is what I found in our documents that allows it: ${t(allows)}.`] : []),
    ...(likeKind ? ['This was a repair with the same material and color as before.'] : []),
    ...(t(toldOk) ? [`I asked before I did it: ${t(toldOk)}. I do not have that in writing.`] : []),
    ...(once.since && old ? sinceSay(old) : []),
    ...(once.side ? [sentence(once.side)] : []),
    ...(heard ? ['I was called to a hearing without being told beforehand which incident it was about, so I could not answer it.'] : []),
    ...(t(plan) ? [`So that the concern does not come up again: ${low(t(plan))}.`] : []),
    // 2026-12-23（14yb2zk）：过户前来的通知，听证排在过户以后，贷款方不接受没结的违规。协会不必让步，只要早几天去看一眼。
    ...(c ? [`I am selling this home, and closing is ${/^(on|in|by|the|next)\b/i.test(c) ? c : `on ${c}`}. An open notice can stop the sale, so I ask you to settle this before then.`] : []),
    // 他写了手里有批准或合规证书：证明在他手里，这封信就把它交上（2026-12-23 丙烷罐帖）。
    ...(holds ? ['I attach a copy, in case it is not in your files. If it covers what the notice describes, please withdraw the notice in writing.'] : []),
    '',
    `Please send me, by ${due}:`,
    bigger ? '1. The section that says who maintains this part of the home, and the section that lets the board require full replacement instead of repair: the document, the wording and the date it was adopted.' : unproven ? '1. The exact rule these notices rely on: the document, the section number, its wording and the date it was adopted.' : '1. The exact rule the notice relies on: the document, the section number, its wording and the date it was adopted.',
    bigger ? '2. Whether this is a violation notice, a request or advice, and the date the board decided it.' : unproven ? unproven.evidence : '2. The evidence: any photo, the date and time it was observed, and who observed it or made the complaint ' + (state === 'Arizona' && !condo ? '(by first and last name, as A.R.S. §33-1803(D) requires).' : '(a name may be left out, but please say whether it was a board member, the manager, an inspector or another owner).'),
    ...(unproven && !fixed ? [] : [fixed ? '3. Written confirmation that the matter is closed and that no fine or charge has been or will be added to my account. If you see something still to fix, tell me exactly what and where.' : bigger ? '3. The date by which the board expects an answer or the work, if there is one.' : '3. Exactly what I am expected to do, and by what date.']),
    ...(fixed || unproven ? [] : ['4. What happens next under the association\'s enforcement policy, including any hearing I am entitled to before a fine.']),
    ...[
      ...mine.asks,
      ...again.asks,
      // 2026-12-23（r/fuckHOA dymoh5：门前种了灌木，通知引的是“建筑物”那一条，另一条明写前院可以种灌木）：两条并排，请它答。
      ...(t(allows) ? ['Whether the provision I name above covers this. If it does, please withdraw the notice in writing. If you believe another provision comes first, tell me which one and why.'] : []),
      ...noticeAsks({ stance: partly ? '' : stance, inside, vendor, restore, loose, defer, likeKind, toldOk, anyOk }),
      ...(unproven?.asks ?? []),
      ...(stance === 'before' ? [] : sinceAsk(old)),
      ...(c ? [
        'A new inspection within five business days, with me or my agent there, so that anything still open is pointed out on the spot. I will send dated photos.',
        `If nothing is left to fix, a written statement before closing that this notice is closed and nothing is owed for it, which I can give to the closing agent and the buyer's lender.`,
        'If the board cannot close it without a hearing, a hearing date before closing. If that is not possible, the most that could be charged for this notice, in writing, so that I can ask the closing agent to hold that amount back and the sale can go ahead.',
      ] : []),
      ...(heard ? [
        'The one incident now under review: its date, time and place, and what is said to have happened. If other incidents are being counted too, list each one.',
        'A copy of any video, photo or statement before anything is decided, and a new date when I can answer it. If nothing shows the incident happened, please close the matter in writing.',
        'How the hearing works: who decides, how long I have, whether I may bring a witness, and when I will get the decision and its reasons in writing.',
      ] : []),
      ...(amount ? [`Waive the ${amount} fine. If the board will not, show how much of it is for each item, take off any item you cannot connect to my home${partly || fixed ? ' or that has been corrected' : ''}, and tell me how to ask for a hearing on the rest.`] : []),
      ...(fixed ? [] : noiseAsks(a, s, { list: true, together: knowsNeighbor }).filter((x) => !t(plan) || !x.startsWith('Whether the steps'))),
      ...(t(plan) ? ['Whether the steps above settle the concern. If not, what else the board would need to close the matter.'] : []),
    ].map((x, n) => `${(fixed ? 4 : unproven ? 3 : 5) + n}. ${x}`),
    // 已经改好或答应改的、赶着过户的：该州写明改好就不能罚的，引那一句（cured-first.mjs）。
    ...(fixed || partly || stance === 'time' || c ? curedLines(state, condo) : []),
    // 亚利桑那 planned community（非公寓）有专门针对违规通知的条文 §33-1803(C)(D)(E)：比只点法名更有用，替换掉那一句。信要按该条用挂号信寄才触发 10 个工作日的答复期，页面步骤里说明。
    ...(state === 'Arizona' && !fixed ? ['', condo ? VIOLATION_AZ_CONDO : VIOLATION_AZ] : []),
    // 有的州规则要先登记（得州、南卡、马里兰）或先发给业主才算数：请对方给出日期和登记号（rules-recorded.mjs）。
    ...(fixed ? [] : ruleFilingLines(state, condo)),
    ...(fixed ? [] : cameraLines(state, condo, a)),
    ...(fixed ? [] : feeLines(state, condo)),
    // 租客：本州写明罚租客前要通知本人的，引那一条（renter-law.mjs）。
    ...(renter && !fixed ? renterFineLines(state, condo, !t(fine)) : []),
    // 有的州写明董事会执行规矩不许任意（enforcement-standard.mjs）。
    ...(unproven || ['disagree', 'notme'].includes(stance) ? enforcementLines(state, condo, `${a}. ${s}`) : []),
    // 早就在那里、已经过了起诉期限的：引该州那一条（too-late.mjs）。
    ...tooLateLines({ state, since: old, about: `${a}. ${s}`, today }),
    // 通知说的是工作用车、警车一类：有的州不许协会禁（work-vehicle.mjs）。
    ...(fixed ? [] : vehicleLawLines({ state, condo, said: `${a}. ${s}` })),
    // 通知说的是公共街道上停车：有的州协会管不着（street-authority.mjs）。
    ...(fixed ? [] : streetLines(state, condo, `${a}\n${s}`, today)),
    // 只管孩子在哪玩、能不能用公共地方的规定，可能是对有孩子家庭的歧视（2026-12-23，u3pygj）。联邦 42 U.S.C. §3604 读过开头句和要点，24 CFR 100.65 的开头句也对得上。
    ...(childRule(`${a}. ${s}`) ? ['', 'A restriction that applies only to children may be discrimination against families with children under the federal Fair Housing Act (42 U.S.C. §3604). Please tell me how this one is consistent with that law.'] : []),
    ...(law && !fixed && state !== 'Arizona' ? ['', `I understand that in ${state}, notice and a hearing before a fine are governed by ${law}. Please tell me how the association is following it in my case.`] : []),
    ...(hold ? ['', amount ? `Until I have this, please hold the ${amount} fine, add no late fee to it, and take no further action on this notice.` : c ? 'Please do not fine me for this while we settle it.' : `Until I have this, please do not fine me or take further action on ${unproven ? 'these notices' : `this ${bigger ? 'request' : 'notice'}`}.`] : []),
    '',
    'Please reply to this email so that we both have a record.',
    ...([name, home].filter(Boolean).length ? ['', ...[name, home].filter(Boolean)] : []),
  ].join('\n');
}

/** 第二封：业主自己请的承包商（2026-12-23，1k5o19i）。修还是换，董事会信的是内行写下来的话；原因和年份说不出就让他写说不出，别为了理赔编一个。 */
export function opinionLetter({ stance = '', about = '', others = '', name = '', home = '' }) {
  if (stance !== 'bigger') return null;
  return [
    'Hello,',
    '',
    `I need a written opinion on a home${home ? ` at ${t(home)}` : ''}. The homeowners association has sent me a request about ${t(about) || 'replacing part of it'}. I want to know whether a repair would be enough.`,
    '',
    'Please look at it and tell me in writing, with dated photos:',
    '1. What is damaged, where, and how much of the whole it is.',
    '2. Whether repairing those spots is enough, and about how many years the rest has left. If it should all be replaced, why.',
    '3. What caused the damage and about when: a storm, age, or the way it was installed. If you cannot tell, please say so.',
    '4. The price of the repair and, separately, the price of a full replacement.',
    '5. Your license number and proof of insurance.',
    ...(t(others) ? ['', `Other homes got the same request (${t(others)}). Please also give a price per home if several are done together.`] : []),
    '',
    'Please do not start any work or contact my insurer. What do you charge for the visit, and when could you come?',
    ...([name, home].filter(Boolean).length ? ['', ...[name, home].filter(Boolean)] : []),
  ].join('\n');
}

/** 几家都被要求整个换：联名信里要的几条。 */
export function biggerJointItems({ stance = '', about = '', others = '' }) {
  if (stance !== 'bigger' || !t(others)) return [];
  return [
    `Give every home the inspection report and marked photos behind the request about ${t(about) || 'the replacement'}`,
    'Hold one meeting with the inspector, open to every home that got the request, before any deadline or fine',
    'Accept a repair where a licensed contractor says in writing that a repair is enough',
    'Get prices from at least two companies for all of these homes together, for repair and for replacement, and offer time to pay',
  ];
}

/** 第二封：给留下这个毛病的卖家或开发商（2026-12-23，r/fuckHOA i486hj：开发商装的围栏一直没按规定上色，过户几个月后通知寄给了新业主）。
 *  协会只认现在的业主，活得先答应做；钱和材料可以同时去问留下它的人。只问三件事，不说他们隐瞒，不说欠多少，不引法条：
 *  合同和披露各州各样，没有读过就不下结论。 */
export function leftByLetter({ leftBy = '', about = '', bought = '', name = '', home = '', today = fineToday() }) {
  const who = t(leftBy);
  if (!who) return null;
  const due = human(addDays(today, VIOLATION_DAYS));
  const b = t(bought).replace(/^(in|on) /i, '');
  return [
    `To ${who.replace(/^(the|my|our)\b/i, (x) => x.toLowerCase())}`,
    '',
    `I own ${t(home) || 'the home I bought from you'}${b ? `, bought ${/^(?:[a-z]+\.? )?\d{4}$/i.test(b) ? 'in' : 'on'} ${b}` : ''}. The homeowners association has sent me a notice about ${t(about) || 'something at the home'}. It was like this when I bought the home.`,
    '',
    `Please tell me by ${due}:`,
    '1. When it was done, by which company, and whether the association was asked and gave its approval. Please send me anything you have in writing.',
    '2. Whether you had a notice from the association about it before the sale.',
    '3. Whether you will have it corrected, or pay what the correction costs. I will send you a written price.',
    '',
    'I am asking the association for time, so an early answer helps us both. Please reply to this email.',
    ...([name, home].filter(Boolean).length ? ['', ...[name, home].filter(Boolean)] : []),
  ].join('\n');
}

/** 第二封：给办过户的公司、双方经纪人、买方贷款方（2026-12-23，14yb2zk）。协会拖着不结案时，真正能让房子过户的是他们：
 *  现在就问清贷款方认什么证明、能不能先留一笔钱。只说通知讲的是什么、正在请协会结案；不说协会的不是，不保证结果。 */
export function closingLetter({ closing = '', about = '', stance = '', name = '', home = '' }) {
  const c = t(closing);
  if (!c) return null;
  const a = t(about);
  return [
    'To the closing agent, both real estate agents and the buyer\'s lender',
    '',
    `The sale of ${home ? t(home) : 'my home'} closes ${/^(on|in|by|the|next)\b/i.test(c) ? c : `on ${c}`}. The homeowners association has an open notice on the home${a ? ` about ${a}` : ''}. ${stance === 'fixed' ? 'The work has been done, and I have asked the association' : 'I have asked the association'} to inspect again and close the notice in writing before closing.`,
    '',
    'So that this does not surprise anyone on closing day, please tell me now:',
    '1. What written proof from the association the lender needs to treat the notice as closed, and who must receive it by what date.',
    '2. If the notice is still open that day, whether the lender would accept an amount held back from my proceeds until the association confirms in writing that it is closed.',
    '3. How much would be held, who would hold it, what would release it, and who prepares and signs that agreement.',
    '',
    'I will forward the association\'s answer as soon as I have it.',
    ...([name, home].filter(Boolean).length ? ['', ...[name, home].filter(Boolean)] : []),
  ].join('\n');
}
