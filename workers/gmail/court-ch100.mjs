// 加州民事骚扰禁止令：把法院 2026-01-01 版的官方表格直接填好（2026-12-22 jimmy：“我们除了教他，能做什么……尽量包办一切”）。
// 要交哪几张、哪几栏由申请人填，照法院自己的说明 CH-100-INFO：CH-100 全部、CLETS-001、CH-109 第 1–2 项、CH-110 第 1–3 项；
// CH-200 是送达人填的回执，我们先填好两边的名字和送了哪几张。写不下的按表格要求放到 MC-025 附页。
// 只填用户说过的事。没说的一律留空，绝不替他勾“否”：这是要宣誓的。签名、日期、案号、法院街道地址留空。
// 这里只算“哪一格填什么”，填 PDF 在用户自己的浏览器里做（app/court-forms.tsx），这些内容不经过我们的服务器。
const t = (x) => String(x || '').trim();
const name = (x) => t(x).replace(/[.\s]+$/, '');

/** 一段字在一个框里大约占几行（按每行 chars 个字）。 */
const lines = (s, chars) => s.split('\n').reduce((n, l) => n + Math.max(1, Math.ceil(l.length / chars)), 0);

/** 自己断行：官方表格的框会把超出右边的字母切掉（2026-12-22 渲染出来看到的）。 */
export const wrap = (text, chars = 82) => text.split('\n').map((l) => {
  const out = [''];
  for (const w of l.split(' ')) {
    const last = out.length - 1;
    if (out[last] && out[last].length + 1 + w.length > chars) out.push(w);
    else out[last] = out[last] ? `${out[last]} ${w}` : w;
  }
  return out.join('\n');
}).join('\n');

/** 太长的附页按词切成一页一页。 */
export function pagesOf(text, max = 34, chars = 82) {
  const out = [];
  let page = '';
  for (const word of text.split(/(?<=\s)/)) {
    if (page && lines(page + word, chars) > max) { out.push(page.trimEnd()); page = ''; }
    page += word;
  }
  if (page.trim()) out.push(page.trimEnd());
  return out;
}

/** 家人一行一个：名字、年龄、关系。最多四个进表格，其余留给附页。 */
export const peopleOf = (text) => t(text).split(/\n|;/).map(t).filter(Boolean).map((l) => {
  const parts = l.split(',').map(t).filter(Boolean);
  const age = parts.slice(1).find((p) => /^(?:age\s*)?\d{1,3}$/i.test(p));
  return { name: parts[0] || '', age: (age || '').replace(/\D/g, ''), relation: parts.slice(1).filter((p) => p !== age).join(', ') };
});

export function californiaForms(a) {
  const me = name(a.name);
  const other = name(a.other);
  const asks = a.asks || [];
  const P = (n, rest) => `CH-100[0].Page${n}[0].${rest}`;
  const v = {};
  const put = (k, x) => { if (t(x)) v[k] = t(x); };
  const tick = (k, on = true) => { if (on) v[k] = true; };
  const attach = [];
  // 写得下就写在框里；写不下就勾“见附页”，全文放 MC-025。
  const long = (box, flag, text, max, item, title) => {
    const s = t(text);
    if (!s) return;
    const w = wrap(s);
    if (w.split('\n').length <= max) { v[box] = w; return; }
    v[box] = `See Attachment ${item}.`;
    v[flag] = true;
    attach.push({ item, title, text: s });
  };
  const yesNo = (yes, no, x) => { if (x === 'yes') v[yes] = true; if (x === 'no') v[no] = true; };
  const court = t(a.county) ? name(a.county).replace(/\s+county$/i, '') : '';

  put(P(1, 'captionRight[0].County[0].CourtInfo[0]'), court);
  put(P(1, 'List1[0].Li1a[0].ProtectedFullName[0]'), me);
  put(P(1, 'List1[0].Li1a[0].ProtectedAge[0]'), a.age);
  const home = { Street: a.street, City: a.city, State: t(a.street) || t(a.city) ? 'CA' : '', Zip: a.zip, Phone: a.phone, Email: a.email };
  for (const [k, x] of Object.entries(home)) put(P(1, `List1[0].Li1b[0].Protected${k}[0]`), x);
  put(P(1, 'List2[0].Item2[0].RestrainedFullName[0]'), other);
  put(P(1, 'List2[0].Item2[0].RestrainedAge[0]'), a.otherAge);
  put(P(1, 'List2[0].Item2[0].RestrainedStreet[0]'), a.otherAddress);

  const people = peopleOf(a.others);
  if (people.length) tick(P(1, 'List3[0].Li3a[0].OtherProtecte[0]'));
  people.slice(0, 4).forEach((p, i) => {
    put(P(1, `List3[0].Li3a[0].OtherProtectedName${i + 1}[0]`), p.name);
    put(P(1, `List3[0].Li3a[0].OtherProtectedAge${i + 1}_no[0]`), p.age);
    put(P(1, `List3[0].Li3a[0].OtherProtectedRelation${i + 1}[0]`), p.relation);
  });
  if (people.length > 4) {
    tick(P(1, 'List3[0].Li3a[0].OtherProtectedTable_OF[0]'));
    const rest = people.slice(4).map((p) => [p.name, p.age && `age ${p.age}`, p.relation].filter(Boolean).join(', ')).join('\n');
    // CH-100 叫附页 3a，CH-110 叫附页 3，各要一张。
    attach.push({ item: '3a', title: 'Additional Protected Persons', text: rest }, { item: '3', title: 'Additional Protected Persons', text: rest, for110: true });
  }
  if (people.length) long(P(1, 'List3[0].Li3b[0].OtherProtectedReasons[0]'), P(1, 'List3[0].Li3b[0].OtherProtectedText_OF[0]'), a.othersWhy, 4, '3b', 'Why Others Need Protection');

  long(P(2, 'List4[0].Item4[0].Relationship[0]'), P(2, 'List4[0].Item4[0].Relationship_OF[0]'), a.relation, 1, '4', 'Relationship of Parties');
  tick(P(2, 'List5[0].Li5b[0].VenueHarassed[0]'), !!court && a.venue === 'happened');
  tick(P(2, 'List5[0].li5c[0].VenueLocation[0]'), !!court && a.venue === 'live');

  // 7a 只问最后一次，7b 问以前的。没单独说最后一次，就把全部经过放进 7a，不替他拆。
  const last = t(a.latest);
  put(P(2, 'List7[0].Li7a[0].Sublist7a[0].Sublia1[0].FactsWhen[0]'), a.latestWhen);
  put(P(2, 'List7[0].Li7a[0].Sublist7a[0].Sublia2[0].FactsWhoElse[0]'), a.witnesses);
  const S7 = 'List7ab[0].Sublist7a[0].LIST1[0].';
  const extra = [t(a.fear) && `How this has affected me: ${t(a.fear)}`, t(a.told) && `What I did to make it stop: ${t(a.told)}`].filter(Boolean).join('\n');
  const main = last || t(a.incidents);
  long(P(3, `${S7}Subitem7a3[0].FactsHarassment[0]`), P(3, `${S7}Subitem7a3[0].FactsHarassment_OF[0]`), [main, extra].filter(Boolean).join('\n'), 7, '7a(3)', 'Describe Harassment');
  yesNo(P(3, `${S7}Subitem7a4[0].FactsWeapon[1]`), P(3, `${S7}Subitem7a4[0].FactsWeapon[0]`), a.weapon);
  if (a.weapon === 'yes') long(P(3, `${S7}Subitem7a4[0].FactsWeaponDesc[0]`), P(3, `${S7}Subitem7a4[0].FactsWeapon_OF[0]`), a.weaponHow, 4, '7a(4)', 'Use of Weapons');
  yesNo(P(3, `${S7}Subitem7a5[0].FactsHarm[0]`), P(3, `${S7}Subitem7a5[0].FactsHarm[1]`), a.harm);
  if (a.harm === 'yes') long(P(3, `${S7}Subitem7a5[0].FactsHarmDesc[0]`), P(3, `${S7}Subitem7a5[0].FactsHarm_OF[0]`), a.harmHow, 4, '7a(5)', 'Harm or Injury');
  yesNo(P(3, `${S7}Subitema6[0].FactsPolice[0]`), P(3, `${S7}Subitema6[0].FactsPolice[1]`), a.cameOut);
  yesNo(P(3, 'List7ab[0].lib[0].FactsPrior[0]'), P(3, 'List7ab[0].lib[0].FactsPrior[1]'), a.before);
  if (a.before === 'yes') {
    const prior = [last ? t(a.incidents) : 'The earlier incidents are included in my answer to 7a(3).', t(a.police) && `Police reports: ${t(a.police)}`, t(a.proof) && `What I can show the court: ${t(a.proof)}`].filter(Boolean).join('\n');
    long(P(3, 'List7ab[0].lib[0].FactsPriorDesc[0]'), P(3, 'List7ab[0].lib[0].FactsPrior_OF[0]'), prior, 4, '7b', 'Previous Harassment');
  }

  if (asks.length) {
    tick(P(4, 'List8[0].Conduct[0]'));
    tick(P(4, 'List8[0].Li8a[0].ConductHarass[0]'));
    tick(P(4, 'List8[0].Li8b[0].ConductContact[0]'), asks.includes('contact'));
    if (asks.includes('property')) {
      tick(P(4, 'List8[0].Li8c[0].ConductOther[0]'));
      v[P(4, 'List8[0].Li8c[0].ConductOtherDesc[0]')] = 'Not come onto my property or damage anything on it.';
    }
  }
  if (asks.includes('away') || (asks.includes('family') && people.length)) {
    const A = 'List9[0].Li9a[0].Sublista[0].';
    tick(P(4, 'List9[0].Stayaway[0]'));
    put(P(4, 'List9[0].Li9a[0].StayawayYards2[0]'), t(a.yards).replace(/\D/g, ''));
    tick(P(4, `${A}Subli9a1[0].StayawayMe[0]`), asks.includes('away'));
    tick(P(4, `${A}Subli9a3[0].StayawayHome[0]`), asks.includes('away'));
    tick(P(4, `${A}Subli9a2[0].StayawayProtected[0]`), asks.includes('family') && people.length > 0);
  }
  tick(P(4, 'List10[0].Lia[0].YesNo9abc_cb[0]'), a.guns === 'unknown');
  tick(P(4, 'List10[0].Lib[0].YesNo9abc_cb[0]'), a.guns === 'no');
  tick(P(4, 'List10[0].Lic[0].YesNo9abc_cb[0]'), a.guns === 'yes');
  if (a.guns === 'yes') put(P(5, 'List10contd[0].List[0].Li1[0].TextField1[0]'), a.gunsWhat);

  if (a.now === true) {
    tick(P(5, 'List11[0].TRO[0]'));
    yesNo(P(5, 'List11[0].Item11[0].TRONotice[0]'), P(5, 'List11[0].Item11[0].TRONotice[1]'), a.warned);
    if (a.warned === 'no') long(P(5, 'List11[0].Item11[0].TRODesc[0]'), P(5, 'List11[0].Item11[0].TRO_OF[0]'), a.warnedWhy, 3, '11', 'Temporary Restraining Order');
  }
  if (a.violent === true) {
    tick(P(6, 'List13[0].NoFee[0]'));
    tick(P(6, 'List13[0].Li13a[0].NoFeeFiling[0]'));
    tick(P(6, 'List13[0].Li13b[0].NoFeeService[0]'));
  }
  put(P(7, 'DateSign[0].PoP[0].PartyName[0]'), me);

  const mc = attach.flatMap(({ item, title, text, for110 }) => {
    const pages = pagesOf(text);
    return pages.map((p, i) => ({
      file: 'mc025.pdf', name: `MC-025 Attachment ${item}${pages.length > 1 ? ` page ${i + 1}` : ''}.pdf`, title: `Attachment ${item}: ${title}${pages.length > 1 ? `, page ${i + 1}` : ''}${for110 ? ' (goes with CH-110)' : ''}`,
      values: { ...(me && other ? { FillText6: `${me} v. ${other}` } : {}), FillText9: item, FillText4: `Attachment ${item}--${title}\n\n${wrap(p)}`, FillText8: String(i + 1), FillText7: String(pages.length) },
    }));
  });
  const own = mc.filter((f) => !f.title.endsWith('CH-110)')).length;
  if (own) v[P(7, 'List17[0].PagesAttached_no[0]')] = String(own);

  const clean = (o) => Object.fromEntries(Object.entries(o).filter(([, x]) => x === true || t(x)));
  const C1 = 'CLETS-001[0].Page1[0].List1[0].Li1[0].';
  const clets = clean({
    [`${C1}nametf[0]`]: other,
    [`${C1}item1firearmME[0]`]: a.guns === 'no',
    [`${C1}item1firearmME[1]`]: a.guns === 'unknown',
    [`${C1}item1firearmME[2]`]: a.guns === 'yes',
    [`${C1}Yestf[0]`]: a.guns === 'yes' ? t(a.gunsWhat) : '',
    'CLETS-001[0].Page2[0].List2[0].Li1[0].yournametf[0]': me,
    'CLETS-001[0].Page2[0].List3[0].Li1[0].agetf[0]': t(a.age),
    'CLETS-001[0].Page2[0].item3phonetf[0]': t(a.phone),
    ...Object.fromEntries(people.slice(0, 4).map((p, i) => [`CLETS-001[0].Page2[0].List4[0].Li1[0].item4nametf${i + 1}[0]`, p.name])),
    'CLETS-001[0].Page2[0].List4[0].Li1[0].item4cb[0]': people.length > 4,
  });
  const H1 = 'CH-109[0].Page1[0].';
  const ch109 = clean({
    [`${H1}rightCaption[0].Court[0].courtInfo[0]`]: court,
    [`${H1}Item1[0].Lia[0].petitionerName[0]`]: me,
    ...Object.fromEntries(Object.entries(home).map(([k, x]) => [`${H1}Item1[0].Lib[0].protected${k}[0]`, x])),
    [`${H1}Item2[0].List2[0].restFullName[0]`]: other,
  });
  const T1 = 'CH-110[0].Page1[0].';
  const ch110 = clean({
    [`${T1}rightCaption[0].County[0].CourtInfo[0]`]: court,
    [`${T1}List1[0].Li1a[0].ProtectedFullName[0]`]: me,
    ...Object.fromEntries(Object.entries(home).map(([k, x]) => [`${T1}List1[0].Li1b[0].Protected${k}[0]`, x])),
    [`${T1}List2[0].Information[0].RestrainedFullName[0]`]: other,
    [`${T1}List2[0].Information[0].RestrainedStreet[0]`]: a.otherAddress,
    // 带星号的三项（年龄、种族、性别）不填，命令进不了警察的数据库。
    [`${T1}List2[0].Information[0].RestrainedAge_no[0]`]: a.otherAge,
    [`${T1}List2[0].Information[0].RestrainedRace[0]`]: a.otherRace,
    ...Object.fromEntries(['male', 'female', 'nonbinary'].map((g, i) => [`${T1}List2[0].Information[0].RestrainedSex_cb[${i}]`, a.otherGender === g])),
    [`${T1}List2[0].Information[0].RestrainedRelation[0]`]: lines(t(a.relation), 60) <= 1 ? a.relation : '',
    [`${T1}List3[0].OtherProtected_cb[0]`]: people.length > 0,
    [`${T1}List3[0].protTbl[0].OtherProtectedTable_OF_cb[0]`]: people.length > 4,
    ...Object.fromEntries(people.slice(0, 4).flatMap((p, i) => {
      const row = `${T1}List3[0].protTbl[0].Protected[0].Protected${i + 1}[0].`;
      const n = Math.min(i + 1, 3); // 第四行的格子在官方表格里也叫 Name3、Age3、Relation3，不是笔误。
      return [[`${row}OtherProtectedName${n}[0]`, p.name], [`${row}OtherProtectedAge${n}_no[0]`, p.age], [`${row}OtherProtectedRelation${n}[0]`, p.relation]];
    })),
  });
  const V1 = 'CH-200[0].Page1[0].';
  const ch200 = clean({
    [`${V1}rightCaption[0].CountyOf[0].CourtInfo_ft[0]`]: court,
    [`${V1}List1[0].item1[0].ProtectedFullName_ft[0]`]: me,
    [`${V1}List2[0].item2[0].RestrainedFullName_ft[0]`]: other,
  });
  return [
    { file: 'ch100.pdf', name: 'CH-100 Request.pdf', title: 'CH-100, your request to the court', values: v },
    ...mc,
    { file: 'clets001.pdf', name: 'CLETS-001 Confidential.pdf', title: 'CLETS-001, confidential, for the police database', values: clets },
    { file: 'ch109.pdf', name: 'CH-109 Notice of Hearing.pdf', title: 'CH-109, notice of hearing (the court fills in the date)', values: ch109 },
    { file: 'ch110.pdf', name: 'CH-110 Temporary Order.pdf', title: 'CH-110, temporary order (the judge signs it)', values: ch110 },
    { file: 'ch200.pdf', name: 'CH-200 Proof of Service.pdf', title: 'CH-200, for the person who hands over the papers', values: ch200 },
  ];
}
