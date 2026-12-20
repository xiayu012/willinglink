// 董事会空缺到凑不齐法定人数时，业主寄“拟向法院申请接管人”的通知（2026-12-19）。
// 读“手里什么都没有”的帖子发现：董事会跑光、没人回信的小区，业主以为无处下手。
// 原文（2026-12-19 读自各州官网）：Fla. Stat. §720.3053、§718.1124；ORS 94.642；Md. Code, Real Prop. §11B-111.5（HOA）、§11-109.3（共管，2026-12-19 读自 hopb.co 全文）。
// 佛州两条连通知格式都是法定的，照抄；没读过原文的州不出信。
import { addDays, fineToday } from './fine-dispute.mjs';
import { human } from './dates.mjs';

export const RECEIVER_STATES = ['Florida', 'Maryland', 'Oregon'];
const t = (x) => String(x || '').trim().replace(/[.\s]+$/, '');

export function receiverNoticeLetter({ state = '', condo = false, hoaName = '', name = '', home = '', others = '', today = fineToday() }) {
  if (!RECEIVER_STATES.includes(state)) return '';
  const hoa = t(hoaName);
  const me = [t(name), t(home)].filter(Boolean);
  if (state === 'Florida') {
    const cite = condo ? '§718.1124' : '§720.3053';
    const member = condo ? `owner of a condominium unit in ${hoa || 'this condominium'}` : `member of ${hoa || 'this homeowners association'}`;
    const board = condo ? 'board of administration' : 'board of directors';
    return [
      'NOTICE OF INTENT TO APPLY FOR RECEIVERSHIP',
      '',
      `YOU ARE HEREBY NOTIFIED that the undersigned ${member} intends to file a petition in the circuit court for appointment of a receiver to manage the affairs of the association on the grounds that the association has failed to fill vacancies on the ${board} sufficient to constitute a quorum. This petition will not be filed if the vacancies are filled within 30 days after the date on which this notice was sent or posted, whichever is later. If a receiver is appointed, the receiver shall have all of the powers of the board and shall be entitled to receive a salary and reimbursement of all costs and attorney's fees payable from association funds.`,
      '',
      ...(me.length ? [...me, ''] : []),
      `Notice given under Florida Statutes ${cite}.`,
    ].join('\n');
  }
  if (state === 'Oregon') {
    const by = addDays(today, 45);
    return [
      `To the Board of Directors, ${hoa || 'our homeowners association'}, and all owners`,
      '',
      'Notice of intended request for a receiver under ORS 94.642.',
      '',
      `The association has failed to fill vacancies on the board of directors sufficient to constitute a quorum. I intend to ask the circuit court to appoint a receiver to manage the affairs of the association.`,
      '',
      `The board vacancies sufficient to constitute a quorum must be filled by ${human(by)}. If they are not, I may file a petition with the court under ORS 94.642(1).`,
      '',
      'If a receiver is appointed, all expenses of the receivership, including the receiver\'s salary, court costs and attorney fees, will be common expenses of the association.',
      ...(me.length ? ['', ...me] : []),
    ].join('\n');
  }
  return [
    `To the ${condo ? 'council of unit owners' : 'governing body'} of ${hoa || (condo ? 'our condominium' : 'our homeowners association')} and ${condo ? 'every unit owner' : 'the owner of every lot'}`,
    '',
    `Notice of intended petition for a receiver under Md. Code, Real Property ${condo ? '§11-109.3' : '§11B-111.5'}.`,
    '',
    `The association has failed to fill vacancies on the ${condo ? 'board of directors' : 'governing body'} sufficient to constitute a quorum. At least three ${condo ? 'unit' : 'lot'} owners intend to petition the circuit court of the county to appoint a receiver to manage the affairs of the association. The receiver would have all powers and duties of a ${condo ? 'board of directors' : 'governing body'} and serve until the vacancies are filled.`,
    '',
    'If the vacancies are not filled within 30 days after this notice is mailed, we may proceed with the petition. The receiver\'s salary, court costs and reasonable attorney\'s fees are expenses of the association.',
    '',
    ...me,
    ...String(others || '').split(/\n|;/).map(t).filter(Boolean),
  ].join('\n').trim();
}
