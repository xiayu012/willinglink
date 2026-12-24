// 照片记录开本时发给业主自己的一封（2026-12-24）：停车、噪音、罚款这些事只要带时间的照片，不牵邻居、不提法院。
import { boardMail } from './violation-case.mjs';
import { cameraUrl } from './violation-link.mjs';

export const photoLogStartMail = (c, id) => boardMail(c, id, 'Your photo record is open', [
  'Nobody else has been contacted.', '',
  `About: ${String(c.data.observed ?? '').trim().replace(/[.\s]+$/, '')}`, '',
  'Take a photo. This opens your camera:', cameraUrl(id), '',
  'On your page you can add where and when, save any photo to attach to your own letter, and print them all with their times.', '',
  'If you did not ask for this, ignore this email and nothing happens.', '', 'Your page:']);
