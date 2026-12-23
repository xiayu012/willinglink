/* 买房时拿到的文件写着能养宠物，买完才被告知禁养（2026-12-23，r/HOA 1dxv3mp）。
 * 原来写了两封差不多的信（宠物信和“规则怎么通过的”），都只问规矩：没说“我是看了你们的文件才买的”，也没请董事会让这只狗留下。
 * 协会也有它的难处：半数以上的人投了票，会长以为已经定了。所以信里给两条都走得通的路：
 *   没登记就书面确认章程照旧；真登记了，也请给买房时已经养着的这一只开例外。不说谁骗了谁，也不说禁养一定无效。
 * 查得最快的是过户公司：买房时就查过登记簿，所以另写一封给它。要改章程是全体业主的事，所以联署那份要求把全文和票数发给每一户。 */
import { amendmentLawLine } from './amendment-recorded.mjs';
import { human } from './dates.mjs';
import { addDays, fineToday } from './fine-dispute.mjs';

const DAYS = 14;
const t = (/** @type {unknown} */ x) => String(x ?? '').trim().replace(/[.\s]+$/, '');
const sentence = (/** @type {unknown} */ x) => { const s = String(x ?? '').trim().replace(/\s+/g, ' '); return s ? (/[.!?]$/.test(s) ? s : `${s}.`) : ''; };
const promises = (/** @type {unknown} */ x) => String(x ?? '').split(/\s*[;\n]\s*/).map(t).filter(Boolean).map((p) => `- ${p[0].toUpperCase()}${p.slice(1)}.`);
const sign = (/** @type {string[]} */ ...who) => (who.filter(Boolean).length ? ['', ...who.filter(Boolean)] : []);

/** 他说的是：买房文件允许宠物，现在又说不许。三样都说到才算。 */
export function petAllowedWhenBought(/** @type {unknown} */ said) {
  const s = String(said ?? '');
  return /\b(bought|purchased|buying|closed on|closing|new owner|just moved in)\b/i.test(s)
    && s.split(/(?<=[.!?])\s+|\n+/).some((x) => /\b(cc\s?&?\s?rs?|covenants?|declaration|documents?|paperwork|bylaws|disclosures?)\b/i.test(x) && /\b(pets?|dogs?|cats?|animals?)\b/i.test(x) && /\b(allow(s|ed)?|permit(s|ted)?|okay|ok)\b/i.test(x) && !/\b(not|never|aren'?t|isn'?t|no longer|don'?t|doesn'?t)\s+(be\s+)?(allow|permit)/i.test(x))
    && /\b(no pets?|no dogs?|pet ban|ban(ned|s)?|prohibit\w*|not allowed|aren'?t allowed|isn'?t allowed|can'?t (have|keep)|cannot (have|keep)|get rid of)\b/i.test(s);
}

export function petBoughtLetter({ pet = '', boughtWhen = '', documents = '', told = '', offer = '', state = '', condo = false, hoaName = '', name = '', home = '', today = fineToday() }) {
  const due = human(addDays(today, DAYS));
  const law = amendmentLawLine(state, condo);
  return [
    hoaName ? `To the Board of Directors and the manager, ${hoaName}` : 'To the Board of Directors and the manager', '',
    `I bought my home here${t(boughtWhen) ? ` (${t(boughtWhen)})` : ''} after reading the community documents I was given before closing. ${sentence(documents) || 'They allow pets.'} I relied on that when I bought.`,
    ...(t(pet) ? [`My pet: ${t(pet)}.`] : []),
    ...(sentence(told) ? ['', sentence(told)] : []),
    '', 'I ask the board to confirm in writing that my pet may stay.',
    ...(law ? ['', law] : []),
    '', `Please send me, by ${due}:`,
    '1. The recorded amendment that changed what the declaration says about pets, with its recording number and date. If there is none, please confirm in writing that the declaration I was given still applies and my pet may live here.',
    '2. If the ban is in the rules and not in the declaration, the text of the rule, the date it was adopted, and the provision that lets a rule take away what the declaration allows.',
    '3. The vote: the notice and the wording sent to owners, how many votes were needed, how many owners voted for and against, and the date.',
    '4. The documents the association or its manager gave the seller, the agents or the closing company for this sale, the date they were sent, and whether the pet ban was among them.',
    '', 'Whatever these show, please put this on the agenda of the next board meeting, tell me its date, and let me speak: a written exception that lets the pet I brought when I bought stay for the rest of its life.',
    ...(promises(offer).length ? ['', 'What I will do:', ...promises(offer)] : []),
    '', 'Until the board has answered, please do not fine me or require my pet to be removed. If the association wants to ban pets, please send every owner the full proposed wording and the number of votes it needs, so that all of us can decide.',
    '', 'Please reply to this email.',
    ...sign(name, home),
  ].join('\n');
}

/** 给过户（产权）公司的一封：登记簿它买房时查过。收信人在小区外面，不提我们。 */
export function closingCompanyLetter({ boughtWhen = '', documents = '', hoaName = '', name = '', home = '' }) {
  return [
    'Hello,', '',
    `You handled the closing on my home${home ? ` at ${t(home)}` : ''}${t(boughtWhen) ? ` (${t(boughtWhen)})` : ''}. ${hoaName ? t(hoaName) : 'The homeowners association'} now says pets are banned. ${sentence(documents) || 'The community documents I was given before closing allow pets.'}`,
    '', 'Please send me:',
    '1. Whether your title search found any recorded amendment to the declaration that changes what it says about pets, with its recording number and date. If it found none, please say so.',
    '2. A copy of the declaration and every recorded amendment in your file.',
    '3. The association documents received for this sale, including any rules, who sent them, and the date.',
    '4. If my owner\'s title policy could cover this, how to open a claim. Please keep this email as my notice.',
    '', 'I am trying to find out what was on record on the day I bought. Please reply to this email.',
    ...sign(name),
  ].join('\n');
}

/** 邻居一起签：反对禁养的那些户也在里面。每项不超过 300 字、不带冒号（收信程序会当成标签）。 */
export const petBoughtJointItems = (today = fineToday()) => [
  `Let every pet that was living in the community on ${human(today)} stay for the rest of its life`,
  'Send every owner the recorded amendment that bans pets, or confirm in writing that there is none and the declaration still applies',
  'Send no fine and require no removal over the pet ban until owners have that answer',
  'If a pet ban is wanted, send every owner the full proposed wording and the number of votes it needs, and let all owners vote',
];
