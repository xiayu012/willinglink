// 申请禁止骚扰令的证据册：给用户自己和邻居的信（2026-12-23）。标题带 [FG-VC-…]，回信只转给申请人（handleViolationMail）。
// 信里不写对方名字，也不替申请人说对方做了什么：邻居是证人，不能先被带着说；对方可能就住在旁边，信也可能被转发。
import { boardMail, violationTag } from './violation-case.mjs';
import { cameraUrl, caseUrl } from './violation-link.mjs';

const bare = (x) => String(x ?? '').trim().replace(/[.\s]+$/, '');
export const harassmentStartMail = (c, id) => boardMail(c, id, 'Your evidence book is open', [
  'Nobody else has been contacted yet.', '',
  'If you are in danger now, call 911 first.', '',
  'Photograph each note, mark or damage where you find it, before you move it. This opens your camera:', cameraUrl(id), '',
  'Then add where and when you found it. On your page you can ask neighbors what they saw, and print everything as numbered exhibits for the court.', '',
  'If you did not ask for this, ignore this email and nothing happens.', '', 'Your page:']);
export const harassmentWitnessMail = (c, id, who) => ({
  subject: `${bare(who)} asks what you saw ${violationTag(c.ref)}`,
  body: [
    `${bare(who)}, a neighbor of yours, is putting together what people saw, and may show it to the police and a court. It is about: ${bare(c.data.observed)}.`, '',
    'If you saw or heard something yourself, write it here in your own words. If a note carries your name and you did not write it, please say that too:', caseUrl(id), '',
    'If you have a photo of it, this opens your camera, or lets you send one you already have:', cameraUrl(id), '',
    `What you send goes to ${bare(who)}, who may give it to the police and the court with your name on it. The person it is about may then see it. You do not have to answer, and if you did not see anything, there is nothing to do.`, '',
    'Please do not go looking for anything, and do not speak to anyone about it on their behalf.',
  ].join('\n'),
});
