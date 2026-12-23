/* 董事会写给每一户：出事时找得到谁（2026-12-23，r/HOA 16j433y：得州两百多户公寓，寒潮水管爆裂，几百人几天没水；
 * 房东不更新联系方式，租客收不到通知，空房断电断暖，董事会想靠改章程解决）。
 * 事情本身：改章程要等律师、等全体业主表决，今年冬天等不了。董事会现在就能做的是问到每一户住着谁、谁有钥匙、空房谁看着。
 * 这份名单也是以后表决的前提：外地房东收不到选票，票数就凑不够。
 * 第一封给业主；第二封是一张门上的纸，给住在里面的人，不靠房东转达。
 * 只问用得着的：不要租约复印件、身份证、驾照（亚利桑那写明不许要租约；得州准许要驾照号，紧急联系用不着）。
 * 引的只是“业主要告诉协会自己和住户的联系方式”，56 个辖区查过；内华达（116.335）要小区文件先写了才能要租客资料，所以那里只请、不引。见 law-sweeps/owner-contact.mjs。 */
import { addDays, fineToday } from './fine-dispute.mjs';
import { human } from './dates.mjs';

export const CONTACT_DAYS = 14;
const t = (/** @type {unknown} */ x) => String(x ?? '').trim().replace(/\s+/g, ' ').replace(/[.\s]+$/, '');

/** @type {Record<string, { hoa?: string, condo?: string }>} */
const DUTY = {
  Arizona: {
    hoa: 'Arizona law (§33-1806.01) lets the association ask who rents a home for just this: the names and contact details of the adults, the dates of the lease, and the vehicles and plates.',
    condo: 'Arizona law (§33-1260.01) lets the association ask who rents a unit for just this: the names and contact details of the adults, the dates of the lease, and the vehicles and plates.',
  },
  California: {
    hoa: 'Cal. Civ. Code §4041(a) asks every owner to tell the association in writing, each year, where to send notices and whom to contact when the owner is away for a long time.',
    condo: 'Cal. Civ. Code §4041(a) asks every owner to tell the association in writing, each year, where to send notices and whom to contact when the owner is away for a long time.',
  },
  Illinois: { condo: 'Under 765 ILCS 605/18(n), an owner who rents out a unit gives the board a copy of the signed lease. If you have done that, you only need to add the phone numbers.' },
  Kentucky: { hoa: 'If this community is governed by the Kentucky Planned Community Act, owners keep their current mailing address and contact information on file with the association\'s secretary.' },
  Maryland: { condo: 'Md. Code, Real Prop. §11-109(c)(3) requires every unit owner to give the association a current mailing address, and an owner may not vote at meetings until that is done.' },
  Massachusetts: { condo: 'If this is a Massachusetts condominium, Mass. Gen. Laws ch. 183A, §4(6) requires every unit owner to give the association, in writing, the names of the tenants or occupants of the unit.' },
  Michigan: { condo: 'Under MCL §559.212(2), an owner who rents out a unit gives the association a copy of the lease or, without one, the names of the people living there. If you have done that, you only need to add the phone numbers.' },
  Ohio: { condo: 'Ohio Revised Code §5311.09(A)(2) and (3) requires every unit owner to give the association, in writing, the addresses and telephone numbers of the owner and of everyone living in the unit, and to report a change within 30 days.' },
  Texas: { condo: 'If our condominium is governed by Texas Property Code chapter 82, §82.114(e) and (f) requires every owner to give the association a mailing address and telephone number, the name and telephone number of anyone else living in the unit, and those of any agent who manages it, and to report a change within 30 days.' },
  Virginia: {
    hoa: 'Va. Code §55.1-1806(B) lets the association require an owner who rents out a home to give the names, contact information and vehicles of the people living there, and of the owner\'s agent.',
    condo: 'Va. Code §55.1-1973(B) lets the association require an owner who rents out a unit to give the names, contact information and vehicles of the people living there, and of the owner\'s agent.',
  },
  Wisconsin: { condo: 'Wis. Stat. §703.15(4)(b) requires every unit owner to give the association a current mailing address, and an owner may not vote at meetings until that is done.' },
};
export const dutyLine = (/** @type {string} */ state, condo = false) => (Object.hasOwn(DUTY, state) ? DUTY[state][condo ? 'condo' : 'hoa'] ?? '' : '');

const FREEZE_EMPTY = 'If nobody lives in the home, or you will be away in freezing weather: who checks on it, whether the power and heat stay on, and whether the water is shut off.';

/** 给全体业主。 */
export function ownerContactLetter({ why = '', freeze = false, insurance = false, vehicles = false, replyTo = '', state = '', condo = false, hoaName = '', name = '', role = '', today = fineToday() } = {}) {
  const due = human(addDays(today, CONTACT_DAYS));
  const law = dutyLine(state, condo);
  const asks = [
    'Your name, home or unit, mailing address, email, and a phone number that you answer at night.',
    'Who lives in the home now: you, family, tenants or nobody. If you rent it out: the name, phone and email of each adult living there, and the first and last day of the lease. We do not need a copy of the lease.',
    'Someone nearby who has a key and can open the door within an hour, with a phone number, and any property manager who acts for you.',
    freeze ? FREEZE_EMPTY : 'If nobody lives in the home: who checks on it, how often, and whether the water is shut off.',
    ...(vehicles ? ['The make, color and license plate of each vehicle kept here, so that we call before we act on a parking problem.'] : []),
    ...(insurance ? ['The name of the company that insures your home, and the date the policy ends. The association\'s policy usually does not pay for everything inside a home, so please ask your agent what is left for you to cover.'] : []),
  ];
  return [
    hoaName ? `To every owner in ${t(hoaName)}` : 'To every owner', '',
    `When something goes wrong in one home, the homes around it often pay for it.${why ? ` ${t(why).charAt(0).toUpperCase()}${t(why).slice(1)}.` : ''} We need to be able to reach you, and the people living in your home, at any hour.`, '',
    `Please reply ${t(replyTo) ? `to ${t(replyTo)} ` : ''}by ${due} with:`,
    ...asks.map((x, i) => `${i + 1}. ${x}`), '',
    ...(law ? [law, ''] : []),
    ...(freeze ? ['If you rent out your home, please also tell your tenants today what to do in a freeze, where the water shuts off, and whom to call. We will put a page on every door as well.', ''] : []),
    'We will use this to reach you in an emergency and to send you notices and ballots. We will not send your phone number or email around the community, and will share them only if the law requires it. Please tell us within a few days when any of it changes.', '',
    `Homes we have not heard from by ${due} go on a list, and a director will call or knock. If water is running through a building and we cannot reach anyone, we may have to shut it off for other homes too, and use any right of entry our documents and the law give us.`,
    ...([name, role].filter(Boolean).length ? ['', [name, role].filter(Boolean).join(', ')] : ['']),
    'For the board',
  ].join('\n');
}

/** 贴在每一扇门上的一页：给住在里面的人。 */
export function doorPage({ freeze = false, replyTo = '', emergency = '', hoaName = '' } = {}) {
  const reach = t(replyTo) ? `Send your name, home or unit and phone number to ${t(replyTo)}` : 'Give a director your name, home or unit and phone number';
  return {
    title: 'For every door: the people who live there',
    recipient: 'Print it for every door. Email it to every resident you can reach',
    subject: freeze ? 'Before it freezes: what to do in your home' : 'How we reach you in an emergency',
    watch: false,
    body: [
      hoaName ? `To everyone living in ${t(hoaName)}, owners and tenants` : 'To everyone living here, owners and tenants', '',
      ...(freeze ? [
        'One frozen pipe can leave the whole building without water. When a freeze is forecast:',
        '1. Keep the heat on, day and night, also when you go out.',
        '2. Open the cabinet doors under sinks on outside walls, so that warm air reaches the pipes.',
        '3. Let faucets drip while it stays below freezing, unless the city or we ask you not to.',
        '4. Find out today where the water to your home shuts off, and make sure you can get to it.',
        '5. If you leave for a night or more, keep the heat on, ask how to shut off the water to your home, and give someone nearby a key.',
        '6. No heat, no power or a leak: call at once. Do not wait for your landlord to answer.', '',
      ] : []),
      ...(t(emergency) ? [`In an emergency, call ${t(emergency)}.`] : []),
      `If you rent, we may only have your landlord's number. ${reach}, so that we can call you directly. This does not change your lease, and your landlord still handles repairs inside your home.`, '',
      'For a fire, a gas smell or danger to anyone, call 911 first.', '',
      hoaName ? `The board of ${t(hoaName)}` : 'The board',
    ].join('\n'),
  };
}
