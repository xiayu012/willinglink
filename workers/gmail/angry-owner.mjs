// 董事会这一侧：一位业主反复冲董事发火（2026-12-23，r/HOA 1kf26af：俄勒冈，贷款 59 比 3 通过后，一位反对的业主上门骂会长、长信不断）。
// 骂人、写长信、说要写文章，多半不是法院禁止令管的事；协会一威胁她，又像是报复。所以做最小的一步：
// 董事会一起回一次实事，定一个联系渠道和答复节奏，请别再上董事家门，并写明业主的权利一样不少。
// 不引法条，不罚款，不威胁；对方说的话不加形容词。
const t = (x) => String(x ?? '').trim().replace(/\s+/g, ' ').replace(/[.;,\s]+$/, '');
const sentence = (x) => { const s = t(x); return s ? `${s[0].toUpperCase()}${s.slice(1)}${/[!?]$/.test(s) ? '' : '.'}` : ''; };

export function angryOwnerLetter({ owner = '', topic = '', facts = '', incident = '', atHome = false, contact = '', every = '', hoaName = '', name = '', role = '' }) {
  return [
    t(owner) ? `Dear ${t(owner)},` : 'Dear neighbor,',
    '',
    `The board has read what you sent us${t(topic) ? ` about ${t(topic)}` : ''}. We are answering together, as a board.`,
    ...(t(facts) ? ['', `Where this stands: ${sentence(facts)}`, 'If one of these facts is wrong, tell us which one and what you have that shows it, and we will look at it.'] : []),
    ...(t(incident) ? ['', `We also need to raise how this has been going. ${sentence(incident)} Please do not do that again.`] : []),
    '',
    'From now on:',
    `1. Please send association business in writing to ${t(contact) || 'the association\'s regular contact address'}, not to individual directors.`,
    `2. We will answer each new question once, in writing, ${t(every) || 'within 14 days'}. We will not keep answering a question we have already answered.`,
    ...(atHome ? ['3. Please do not come to a director\'s home about association business.'] : []),
    '',
    'For an emergency at the property, call the usual number right away.',
    '',
    'You keep every right you have as an owner. You can come to open meetings and speak, vote, run for the board, ask for records, and talk with other owners, including to disagree with us. This is not a violation notice, and there is no fine.',
    '',
    `The Board of Directors${t(hoaName) ? `, ${t(hoaName)}` : ''}`,
    ...(t(name) ? [`Sent for the board by ${[t(name), t(role)].filter(Boolean).join(', ')}`] : []),
  ].join('\n');
}

/** 有人用像协会的地址收委托票或选票：给全体业主说明哪个是协会的。不点名，也不说别人不能拉票。 */
export function officialAddressNotice({ lookalike = '', contact = '', hoaName = '' }) {
  if (!t(lookalike)) return '';
  return [
    `To all owners${t(hoaName) ? `, ${t(hoaName)}` : ''}`,
    '',
    `Some owners received a form or message that used this address: ${t(lookalike)}. It does not belong to the association.`,
    ...(t(contact) ? ['', `The association's address is ${t(contact)}.`] : []),
    '',
    'Any owner may campaign and ask for your support. Before you sign or return a proxy, ballot or other form, check who it goes to. If you returned one and thought it was going to the association, tell us.',
    '',
    'The Board of Directors',
  ].join('\n');
}
