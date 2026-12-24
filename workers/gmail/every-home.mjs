// 发给每一户的一张署名短说明（2026-12-24，读帖 r3o5uc、b47ukn、uz6do5、1nhrp7g：匿名信发给了所有人、有人在会上会下说董事会违法、
// 账乱了业主只听到一面、别户可能被没经过委员会的罚款罚过；这些都要让每一户看到同一张纸，原有的便条只写给一个人）。
// 只写发信人自己填的事实：不引法条、不写后果、不评价对方；固定留一句“哪里不对请告诉我，我来改”，对被提到的人公平。
// 从发信人自己的邮箱发，或打印塞门；我们不代发。要大家表态时用征求每户意见（app/owner-survey）。
export const KINDS = {
  answer: { label: 'Answer something that has been said about me', subject: 'My side', open: 'You may have received or heard something about me or my home. Here is my side, with my name on it.', what: 'What was said, and what actually happened' },
  facts: { label: 'Set out the facts on a matter that affects all of us', subject: 'The facts so far', open: 'There has been talk about this, so here is what I know and where it comes from.', what: 'What happened, with dates and where each fact comes from' },
  status: { label: 'Tell everyone where things stand', subject: 'Where things stand', open: 'Here is where this stands today.', what: 'What has happened and what comes next' },
  affected: { label: 'Tell neighbors who may have been charged or affected too', subject: 'This may affect your home', open: 'I came across something that may have affected your home too. Please check your own records.', what: 'What happened, and how a neighbor can tell whether it touched them' },
};

const clean = (v, max) => String(v ?? '').replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g, '').trim().slice(0, max);

export function everyHomeNote(a = {}) {
  const kind = KINDS[a.kind] ?? KINDS.facts;
  const about = clean(a.about, 120);
  const what = clean(a.what, 2000);
  const done = clean(a.done, 800);
  const open = clean(a.open, 600);
  const ask = clean(a.ask, 600);
  const home = clean(a.home, 100);
  return {
    subject: `${kind.subject}${about ? `: ${about}` : ''}`,
    body: [
      'Dear neighbors,', '',
      kind.open, '',
      ...(what ? [what, ''] : []),
      ...(done ? ['What I have done:', done, ''] : []),
      ...(open ? ['What I do not know yet:', open, ''] : []),
      ...(ask ? ['What I am asking:', ask, ''] : []),
      'If anything here is wrong, or you saw it differently, please tell me and I will correct it. You can reach me directly.', '',
      clean(a.name, 100) || 'Your name',
      ...(home ? [home] : []),
      ...(clean(a.phone, 40) ? [clean(a.phone, 40)] : []),
    ].join('\n'),
  };
}
