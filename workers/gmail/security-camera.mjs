// 业主自己装的安防摄像头、门铃摄像头，协会能不能禁（2026-12-23，r/fuckHOA 1xh4222：小区有持枪劫车未遂，协会以线缆外露为由要求拆门上的摄像头，也不肯开听证）。
// 56 个辖区查过，只有得州和犹他有专门针对摄像头的条文，都读过原文，结论在 law-sweeps.mjs；别的州信里不提。
// 边界照实写进信里：得州不管公寓，也允许协会禁止装在业主私有地以外的摄像头；犹他只保护紧挨着自家门窗的，公寓还可禁止装在不相连的公共区域。
// 协会嫌线缆难看可能有道理，所以信里请它说清怎样处理线缆就行，不说“你们无权管”。犹他管声明书的那一款只引读到原文的规则条款。
const TX = 'Under Tex. Prop. Code §202.023(b), a property owners\' association may not adopt or enforce a restrictive covenant that prevents a property owner from building or installing security measures, including a security camera. Under §202.023(c), it may prohibit a camera placed somewhere other than the owner\'s private property. The section does not cover condominiums. If the board believes my camera is not on my private property, please tell me what that is based on.';
const UT_HOA = 'Under Utah Code §57-8a-218(22)(a), an association rule may not prohibit a lot owner from installing a personal security camera immediately adjacent to the entryway, window or other outside entry point of the owner\'s dwelling unit.';
const UT_CONDO = 'Under Utah Code §57-8-8.1(5), a condominium rule may not prohibit a unit owner from installing a personal security camera immediately adjacent to the entryway, window or other outside entry point of the unit. A rule may prohibit one in a common area that is not physically connected to the unit.';
const ASK = 'If the concern is how the camera or its wiring looks, please tell me exactly what would settle it with the camera still in place.';

export const CAMERA_STATES = ['Texas', 'Utah'];

/** 这件事说的是不是业主自己的摄像头。“被摄像头拍到”“协会的摄像头”是证据，不算。 */
export function aboutOwnCamera(/** @type {unknown[]} */ ...texts) {
  const s = texts.map((x) => String(x ?? '')).join('\n')
    .replace(/\b(on|by|from|via|in) (an? |the |your |their |its |our )?([\w'’-]+ ){0,2}cam(era)?s?\b/gi, ' ')
    .replace(/\b(the )?(association|hoa|board|community|clubhouse|pool|gate)('s|’s)? (security |surveillance |video )?cam(era)?s?\b/gi, ' ');
  return /\bcameras?\b|\b(security|doorbell|surveillance) cams?\b|\bvideo doorbells?\b/i.test(s);
}

/** 信里的一段；不是摄像头的事、或该州没有这条法，就是空数组。condo 传 null 表示不知道是不是公寓。 */
export function cameraLines(/** @type {string} */ state, /** @type {boolean | null} */ condo, /** @type {unknown[]} */ ...texts) {
  if (!CAMERA_STATES.includes(state) || !aboutOwnCamera(...texts)) return [];
  if (state === 'Texas') return condo ? [] : ['', `${TX} ${ASK}`];
  const law = condo === null ? `${UT_HOA} ${UT_CONDO}` : condo ? UT_CONDO : UT_HOA;
  return ['', `${law} ${ASK}`];
}
