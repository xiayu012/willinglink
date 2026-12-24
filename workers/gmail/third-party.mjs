// 写给和这件事有关的第三方（2026-12-24）：房东、贷款银行、过户或产权公司、保险经纪。
// 只告知和请对方做一件事：不引法条、不写后果、不提我们的牌子（老板：对 HOA 以外的人不报 FretGone 的名字）。
export const PARTIES = {
  landlord: { label: 'My landlord or property manager for my rental', role: 'Landlord', relation: (home) => `I rent ${home} from you.`, ask: 'Please tell me in writing whether you will take this up with the association, or whether you want me to.' },
  lender: { label: 'The bank that holds my mortgage', role: 'Loan servicing team', relation: (home) => `You hold or service the loan on ${home}.`, ask: 'Please tell me in writing whether the association has contacted you about this home and what you need from me.' },
  title: { label: 'The title or closing company', role: 'Closing team', relation: (home) => `You handled the title or closing for ${home}.`, ask: 'Please send me the association documents and statements that are in the closing file.' },
  insurer: { label: 'My insurance agent', role: 'Insurance agent', relation: (home) => `You arranged my insurance for ${home}.`, ask: 'Please tell me in writing whether my policy may cover this and whether I need to report it now.' },
};

const clean = (v, max) => String(v ?? '').replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g, '').trim().slice(0, max);

export function thirdPartyLetter(a = {}) {
  const party = PARTIES[a.party] ?? PARTIES.landlord;
  const home = clean(a.home, 200) || 'my home';
  const what = clean(a.what, 1500);
  const ref = clean(a.reference, 100);
  return {
    subject: `${clean(a.home, 100) || 'My home'}: a question for you`,
    body: [
      `Dear ${clean(a.to, 100) || party.role},`, '',
      party.relation(home) + (ref ? ` Reference: ${ref}.` : ''), '',
      ...(what ? ['What has happened:', what, ''] : []),
      clean(a.ask, 600) || party.ask, '',
      'A short reply by email is enough. Thank you.', '',
      clean(a.name, 100) || 'Your name',
      ...(clean(a.phone, 40) ? [clean(a.phone, 40)] : []),
    ].join('\n'),
  };
}
