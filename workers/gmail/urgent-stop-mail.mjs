// 请法院叫停工程：给业主和邻居的几封短信（2026-12-23）。标题带 [FG-VC-…]，直接回信也能转到业主手里（handleViolationMail）。
import { boardMail, violationTag } from './violation-case.mjs';
import { cameraUrl, caseUrl } from './violation-link.mjs';

const bare = (x) => String(x ?? '').trim().replace(/[.\s]+$/, '');
export const evidenceMail = boardMail;
export const evidenceStartMail = (c, id) => boardMail(c, id, 'Your evidence book is open', [
  'Nobody else has been contacted yet.', '',
  `About: ${bare(c.data.observed)}`, '',
  'Take a photo of how it looks right now. This opens your camera:', cameraUrl(id), '',
  'On your page you can ask neighbors for their photos and what they saw, and print everything as a numbered evidence book for the lawyer.', '',
  'If you did not ask for this, ignore this email and nothing happens.', '', 'Your page:']);
/** 发给邻居：谁在问、为什么、会给谁看，一次说清。 */
export const witnessMail = (c, id, who) => ({
  subject: `${bare(who)} asks what you saw ${violationTag(c.ref)}`,
  body: [
    `${bare(who)}, an owner in ${bare(c.hoa_name) || 'your community'}, may ask a court to pause this until both sides are heard: ${bare(c.data.observed)}.`, '',
    'If you saw it yourself, one tap here takes a photo and sends it:', cameraUrl(id), '',
    'Or write in your own words what you saw:', caseUrl(id), '',
    `What you send goes to ${bare(who)}, who may give it to a lawyer, the court and the association with your name on it. You do not have to answer, and if you did not see anything, there is nothing to do.`, '',
    'Take photos only from where you are normally allowed to be, and leave out faces and the inside of homes.',
  ].join('\n'),
});
