// 业主写给物业的信。单独放一个文件：网页也要用它，follow-up.mjs 连着打电话那套，不能带进网页。
/** 业主写给物业的信。格式和 follow-up.mjs 的 parseDirectBody 对得上（“I own … in …”“My request:”“tried your office at”），改字要两边一起改。 */
export function ownerRequestLetter({ request = '', asked = '', phone = '', home = '', hoaName = '', name = '' }) {
  const t = (/** @type {unknown} */ x) => String(x ?? '').replace(/\s+/g, ' ').trim().replace(/[.\s]+$/, '');
  const tel = /^[+()\d][\d ()+.-]{6,20}\d$/.test(t(phone)) ? t(phone) : '';
  return [
    'Hello,',
    '',
    ...(t(home) || t(hoaName) ? [`I own ${t(home) || 'a home'}${t(hoaName) ? ` in ${t(hoaName)}` : ''}.`, ''] : []),
    ...(t(request) ? [`My request: ${t(request)}.`, ''] : []),
    ...(t(asked) ? [`I asked before: ${t(asked)}.`] : []),
    tel ? `I tried your office at ${tel} and have not heard back.` : 'I have not heard back.',
    'Please reply with an answer or a date. Use Reply All.',
    '',
    'Thank you,',
    ...(t(name) ? [t(name)] : []),
  ].join('\n').replace(/\n+$/, '');
}
