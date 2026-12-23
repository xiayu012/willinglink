// 法条扫描共用的东西：辖区表、主题、读本地条文、下载网页、核对摘句逐字存在。extract.mjs 和 verify.mjs 都从这里拿（不花钱，这里没有任何模型调用）。
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { execSync, execFile } from 'node:child_process';
import { promisify } from 'node:util';
const execFileP = promisify(execFile);
const HERE = path.dirname(fileURLToPath(import.meta.url));
const LAW = process.env.LAW_DB || path.resolve(HERE, '../../.lawdb');
const OUT = path.join(HERE, 'out');
fs.mkdirSync(OUT, { recursive: true });
fs.mkdirSync(path.join(LAW, 'web'), { recursive: true });
const ST = { Alabama:'AL', Alaska:'AK', Arizona:'AZ', Arkansas:'AR', California:'CA', Colorado:'CO', Connecticut:'CT', Delaware:'DE', 'District of Columbia':'DC', Florida:'FL', Georgia:'GA', Hawaii:'HI', Idaho:'ID', Illinois:'IL', Indiana:'IN', Iowa:'IA', Kansas:'KS', Kentucky:'KY', Louisiana:'LA', Maine:'ME', Maryland:'MD', Massachusetts:'MA', Michigan:'MI', Minnesota:'MN', Mississippi:'MS', Missouri:'MO', Montana:'MT', Nebraska:'NE', Nevada:'NV', 'New Hampshire':'NH', 'New Jersey':'NJ', 'New Mexico':'NM', 'New York':'NY', 'North Carolina':'NC', 'North Dakota':'ND', Ohio:'OH', Oklahoma:'OK', Oregon:'OR', Pennsylvania:'PA', 'Rhode Island':'RI', 'South Carolina':'SC', 'South Dakota':'SD', Tennessee:'TN', Texas:'TX', Utah:'UT', Vermont:'VT', Virginia:'VA', Washington:'WA', 'West Virginia':'WV', Wisconsin:'WI', Wyoming:'WY', 'Puerto Rico':'PR', Guam:'GU', 'U.S. Virgin Islands':'VI', 'Northern Mariana Islands':'MP', 'American Samoa':'AS' };
const TOPICS = {
  director_conflicts: { kw: /conflicts? of interest|interested director|self-dealing|personal (profit|interest|benefit|gain)|abstain|recuse|shall not vote|fiduciar|duty of (care|loyalty)|business[- ]judgment|wanton and willful|good faith[^.]{0,80}best interest/gi, ask: "rules on HOA or condominium board members' conflicts of interest and duties: whether a director with a personal interest must disclose it and abstain from voting, whether interested-director contracts are void or voidable, directors' fiduciary duty, duty of care or loyalty, the business-judgment rule or liability standard, bans on director compensation, and ways owners can hold directors accountable other than removal. Include a sentence only if it states such a rule." },
  management: { kw: /managing agent|manage?ment (company|firm|contracts?|agreements?)|any management,|terminated? without penalty|community (association )?manager[^.]{0,80}(licen[cs]|certific|register)|(licen[cs]|certific)[^.]{0,60}community (association )?manager|(former|outgoing|previous|terminated) (community )?(manager|management)/gi, ask: "rules on HOA or condominium property management companies and community association managers: whether managers must be licensed, certified or registered with the state, whether the association may terminate a management contract early (for example contracts signed while the developer controlled the board) and on how many days' notice, managers' disclosure of conflicts of interest, and deadlines for a former manager to turn over the association's records and funds. Include a sentence only if it states such a rule." },
  towing: { kw: /\btow(ed|ing|-away)?\b|remov(e|al) of (a |any )?(unauthorized |improperly parked )?vehicles?|parking (rules?|violations?|enforcement)|public (streets?|roads?|roadways?)|thoroughfare/gi, ask: "rules on towing or removing vehicles parked on HOA, condominium or other private residential property: whether the association or property owner may tow, required warning signs (size, wording, placement) or advance notice to the vehicle owner, waiting periods, and whether an association may enforce parking rules on public streets. Include a sentence only if it states such a rule." },
  director_removal: { kw: /remov[^.]{0,200}(director|executive board|board member|member of the board|trustee)|(director|executive board|board member|trustee)[^.]{0,200}(remov|vacan|vacat)|determine the qualifications/gi, ask: "who may remove a director or executive board member who was elected by the owners or members of an HOA, condominium association or nonprofit corporation: removal by vote of the owners or members, limits saying the board may not determine the qualifications or terms of office of its members, and the cases in which the board itself may remove a director or declare the seat vacant (missed meetings, unpaid assessments, lost eligibility, conviction)" },
  office_court: { kw: /(validity|determin\w*|review\w*|contest\w*|challeng\w*)[^.]{0,200}(election|removal|appointment|right of any person to hold)|contested election|review of elections?/gi, ask: "an action in which a court or state agency determines the validity of an election, appointment, removal or resignation of a director or officer of an HOA, condominium association, nonprofit corporation or corporation, or who is entitled to hold the office, including who may bring it and the time limit. Do not include provisions that only let a court remove a director for misconduct" },
  owner_speech: { kw: /peaceably assemble|assemble peacefully|(owners?|members?|residents?)[^.]{0,120}(assembl|canvass)|(discuss|communicat)[^.]{0,80}(association|community) (matters|affairs|business|operation)|regulation of assembly/gi, ask: "that owners or residents have a right to assemble, meet or discuss association matters with each other, which the association may not prohibit" },
  owner_membership: { kw: /membership[^.]{0,160}(appurtenant|unit owners?|lot owners?|consist)|(unit|lot|property) owners?[^.]{0,80}(members? of the association|membership)|consists? exclusively of/gi, ask: "that every unit owner or lot owner is a member of the condominium or homeowners association by virtue of owning the unit or lot" },
  dispute_channel: { kw: /meet and confer|dispute resolution|complaint procedure|presuit mediation|request (for )?(a )?hearing|(mediation|arbitration)[^.]{0,120}(owner|association)/gi, ask: "a procedure that a unit owner or lot owner can start to resolve a dispute with the association and that the association must provide or may not refuse, such as meet and confer, a hearing on the owner's request, an association complaint procedure, or mediation or arbitration on demand" },
  lien_contest: { kw: /(contest|contesting) (of )?(the |a )?(claim of )?lien|(notice|demand|request)[^.]{0,120}\bto (commence|bring|institute|file|enforce|foreclose)\b[^.]{0,60}(suit|action|foreclos|lien)|(association|assessments?|common expenses?)[^.]{0,120}\blien\b[^.]{0,200}\b(void|lapses?|expires?|extinguish\w*|discharged?|unenforceable)\b/gi, ask: "that after a condominium, homeowners or property owners association has recorded or claimed a lien for assessments, the owner may give or record a notice, contest or demand that forces the association to file suit or foreclose within a stated time, or else the lien is void, released or extinguished. If a rule is split into numbered parts, list every part. Do not include a time limit that runs by itself without any notice from the owner, a notice the association gives the owner, a lawsuit the owner must file, or rules for mechanics' and construction liens" },
  tenant_fine_notice: { kw: /(tenant|lessee|occupant|invitee|person against whom)[^.]{0,300}(\bfines?\b|sanction|opportunity to be heard|penalt)|(\bfines?\b|sanction|opportunity to be heard|penalt)[^.]{0,300}(tenant|lessee|occupant|invitee|person against whom)/gi, ask: "that when a homeowners, planned community or condominium association fines or sanctions a tenant, lessee or other occupant who is not the owner (or fines the home for what the tenant did), the tenant or occupant personally must be given notice, a hearing, an opportunity to be heard or a written demand. Do not include rules that give notice only to the unit owner or member, rules about late rent, eviction by a landlord, assessments, or fines by a city or a housing authority" },
  landlord_disclosure: { kw: /(landlord|lessor|rental agreement|tenant|dwelling)[^.]{0,400}\b(names?|identity)\b[^.]{0,120}address|\b(names?|identity)\b[^.]{0,120}address[^.]{0,300}(landlord|lessor|rental agreement|tenant)|authorized to manage the (premises|dwelling)/gi, ask: "that the landlord of an ordinary residential rental (or the landlord's agent) must tell the tenant in writing, in the lease, or by a posted notice the name and address of the owner or of a person authorized to receive notices for the owner, or of the person who manages the premises. Do not include mobile home park rules, where a security deposit is held, or registration filed only with a city or a state agency that the tenant is not told about" },
  presuit_offer: { kw: /presuit mediation|request for resolution|notice of (the )?claim|dispute resolution program|mediation|alternative dispute resolution|(before|prior to) (initiating|commencing|filing|instituting)[^.]{0,80}(litigation|action|suit|proceeding)/gi, ask: "that before a homeowners, planned community or condominium association and an owner may sue each other over the governing documents, the party who wants to sue must first send the other side a written offer, demand, notice of claim or request to mediate, arbitrate or negotiate (or first file the claim with a state agency for mediation), and must wait for the answer or a stated time. If a rule is split into numbered parts, list every part. Do not include construction defect claims against a developer or builder, notices before collecting assessments, fining or foreclosing, a rule that only lets the association adopt its own dispute procedure, or mediation the parties may choose but need not try" },
  agenda_limit: { kw: /agenda|(item|matter)s? (of business )?not (included|listed|stated|specified) (on|in) the (notice|agenda)/gi, ask: 'a rule limiting what an HOA or condominium board may discuss, take up or act on to matters listed on the meeting agenda or in the meeting notice; a sentence saying an item not listed may be taken up only in an emergency counts' },
  owner_inquiry: { kw: /(written )?(inquir(y|ies)|complaints?)[^.]{0,200}(respond|response|answer|acknowledg|board|association)|certified mail[^.]{0,80}inquiry/gi, ask: "that an association or its board must respond to or act on an owner's written inquiry or complaint within a stated time" },
  existing_pets: { kw: /\bpets?\b|(household|domestic(ated)?|companion) animals?|\bdogs?\b|keeping of animals/gi, ask: "that an owner in a condominium, homeowners association, planned community or cooperative may keep a pet or animal the owner already has when a pet rule or pet limit is adopted, changed or first enforced; that an association may not forbid owners from keeping a pet; or a special vote needed to adopt or change a pet restriction. Do not include provisions about service or assistance animals, landlord and tenant pet deposits, animal control, or disclosure lists that only mention pets" },
  receiver: { kw: /receiver/gi, ask: 'a court appointing a receiver (or trustee/custodian) for an HOA or condominium association, or for a unit, including when it can happen, who may ask, and what the receiver may do. Include a sentence only if it states when or how a receiver may be appointed or what the receiver may do.' },
  records_penalty: { kw: /(penalt|per day|fine of|\$[0-9][0-9,]*)[^.]{0,200}(record|book|document|inspect)|(record|book|document|inspect)[^.]{0,200}(penalt|per day|\$[0-9][0-9,]*|attorney)/gi, ask: 'a penalty, daily fine, damages, attorney fees or other consequence when an association fails to make records available to a member or owner, or the deadline for it to respond to a records request. Include a sentence only if it states a deadline or a consequence for withholding records.' },
  fine_hearing: { kw: /(fine|penalt)[^.]{0,300}(hearing|opportunity to be heard|notice)|(hearing|opportunity to be heard)[^.]{0,300}(fine|penalt)/gi, ask: 'the procedure an association must follow before imposing a fine on an owner: written notice, a hearing or opportunity to be heard before the board or a committee, a number of days, who decides, or a limit on the fine amount. Include a sentence only if it states such a requirement or limit.' },
  meeting_court: { kw: /(annual|regular|special) meeting[^.]{0,300}(court|circuit|district|superior)|(court|circuit|district|superior)[^.]{0,300}(order|compel|call)[^.]{0,100}meeting|fails? to (hold|call)[^.]{0,80}meeting/gi, ask: 'what an owner or member can do when the association fails to hold its annual or required meeting: a court ordering or compelling a meeting, a deadline after which owners may call a meeting themselves, or a court-ordered election. Include a sentence only if it states such a remedy or deadline.' },
  directors_records: { kw: /director[^.]{0,200}(inspect|examin|books|records)|(inspect|examin)[^.]{0,200}director/gi, ask: 'a director of a nonprofit corporation, HOA or condominium association having a right to inspect or copy the corporation\'s books and records, as distinct from the right of ordinary members. Include a sentence only if it speaks of directors (not only members).' },
  deemed_approval: { kw: /(deemed|considered|presumed|shall be) (to be )?(approved|granted|consented)|failure (of the (board|committee|association) )?to (respond|act|approve|disapprove|deny)|within [a-z0-9() -]{1,25} days[^.]{0,200}(approv|disapprov|architectural)/gi, ask: 'an architectural or improvement application to the association being deemed approved or allowed to proceed if the association does not answer within a time limit, or a deadline by which the association must decide. Include a sentence only if it states a response deadline or a deemed-approval consequence.' },
  // 州级受理业主投诉的部门（2026-12-21 线上实测：业主被协会无视后，网站 AI 说不出州里哪个部门受理投诉，例：弗吉尼亚公寓业主要账目没人理）。
  state_complaint_office: { kw: /ombuds|(division|commission|department|office|agency|bureau)[^.]{0,120}(complaint|investigat|hearing|petition)|(complaint|petition)[^.]{0,120}(division|commission|department|office|agency|bureau)/gi, ask: 'a state agency, ombudsman, office, division or commission that receives or investigates complaints by owners about an HOA, planned community or condominium association: which office it is, what it can do (mediate, hold hearings, issue orders, impose fines, or only record or refer), whether the owner must first use the association\'s own complaint procedure, and any deadline or filing fee. Include a sentence only if it states such an office\'s role or powers, or such a requirement, deadline or fee.' },
  // 维修责任（2026-12-21 jimmy “动手”：按帖子数从多到少查，“漏水和谁负责修”3535 帖排第一）。
  board_elections: { kw: /open meeting|meetings? (of the (executive )?board|of the unit owners|of the members)|notice of (any|each|the) meeting|proxy|proxies|absentee|secret ballot|ballots?|election of (directors|board)|remov(e|al) (of )?(a |any )?(director|board member)/gi, ask: "rules on HOA or condominium association meetings and elections: whether board and owner meetings must be open to owners and how many days' notice they need, owners' right to attend or speak, proxy voting, mail, absentee, electronic or secret ballots, the vote needed to remove a director, and election procedures (nominations, ballots, counting, inspectors). Include a sentence only if it states such a rule." },
  governing_docs: { kw: /amend(ment|ed)? (of|to) (the )?(declaration|bylaws|covenants|rules|governing documents)|(declaration|bylaws|covenants)[^.]{0,80}may be amended|retroactiv|grandfather|copies of (the )?(declaration|bylaws|governing documents)/gi, ask: "how an HOA or condominium association's declaration, bylaws or rules may be amended (the share of owners who must vote or agree, required notice, recording, when an amendment takes effect, a time limit for challenging it), limits on applying a new rule or amendment to things that existed before it (retroactivity or grandfathering), and the association's duty to give owners copies of its governing documents. Include a sentence only if it states such a vote, notice, recording, effective date, time limit, retroactivity limit or copy duty." },
  architectural: { kw: /architectural|design review|(approv|disapprov)[^.]{0,80}(proposed|change|alteration|improvement|modification)|(prohibit|restrict)[^.]{0,120}(flag|solar|renewable energy|antenna|satellite|political sign|xeriscap|drought|electric vehicle|charging station|clothesline)/gi, ask: "rules for how an HOA or condominium association reviews an owner's request to change, build or landscape (written standards, a written decision with reasons, a right to reconsideration or appeal, approval deemed given if the association does not answer in time, decisions not arbitrary), and things the association may not prohibit or unreasonably restrict, such as flags, solar panels or other renewable energy devices, satellite dishes or antennas, political signs, drought-tolerant landscaping, electric vehicle charging stations or clotheslines. Include a sentence only if it states such a procedure, standard or protection." },
  special_assessments: { kw: /special assessment|reserve (fund|account|study)|reserves? for (capital|replacement|deferred)|assessment[^.]{0,120}(percent|per cent)[^.]{0,80}(greater|exceed|increase)|(increase|raise)[^.]{0,60}assessment[^.]{0,150}(approv|vote|ratif)/gi, ask: "limits on special assessments or increases in regular assessments by an HOA or condominium association (a percentage cap, a required owner vote, approval or ratification, a required notice, or a right of owners to reject the budget), and requirements that the association keep reserve funds or do a reserve study. Include a sentence only if it states such a limit, vote, notice or reserve requirement." },
  late_fees: { kw: /late (charge|fee|payment)|deemed late|delinquen[^.]{0,80}interest|interest[^.]{0,80}(delinquen|past due|unpaid assess)|applied first/gi, ask: "limits on what an HOA or condominium association may charge when an owner pays assessments late: a cap on the late charge or late fee, a cap on the interest rate, a grace period before a payment counts as late, notice required before a late charge, or the order in which an owner's payment must be applied (for example interest first, then late fee, then assessment). Include a sentence only if it states such a limit, period, notice or order." },
  maintenance_duty: { kw: /(maint|repair|upkeep|replac)[^.]{0,200}(common (element|area)|limited common|unit)|(leak|water damage)[^.]{0,200}(liab|responsib|repair)/gi, ask: 'who must maintain, repair and replace the common elements, limited common elements and units (the association or the unit owner), and who is liable for damage such as water leaks coming from the common elements or another unit. Include a sentence only if it assigns such a maintenance, repair or damage responsibility.' },
  foreclosure: { kw: /foreclos/gi, ask: 'conditions or limits on an HOA or condominium association foreclosing its assessment lien: a minimum amount owed, a minimum number of months or days overdue, a required board vote, required prior notices or waiting periods, a ban on foreclosing for fines or late fees only, or required court action. Include a sentence only if it states such a condition or limit.' },
};
// 网页里没解开的空格符号（&#8194;）和认不出的字符，模型摘句时会自然写成空格，两边都当空格比（2026-12-23 内华达 118A.260 考题因此挂过）。
const norm = (s) => s.replace(/&#(?:8194|8195|8201|160|x2002|x2003|x2009|xa0);|\uFFFD/gi, ' ').replace(/[’‘]/g, "'").replace(/[“”]/g, '"').replace(/\s+/g, ' ').trim();
function filesFor(name) {
  const ab = ST[name]; const slug = name.toLowerCase().replace(/[. ]+/g, '-').replace('u-s-', '');
  const out = [];
  for (const dir of ['hopb', 'official', 'official2', '.']) {
    const d = path.join(LAW, dir); if (!fs.existsSync(d)) continue;
    for (const f of fs.readdirSync(d)) {
      if (!f.endsWith('.txt')) continue;
      const low = f.toLowerCase();
      const hit = dir === 'hopb' ? low.startsWith(slug + '-') : new RegExp(`^${ab.toLowerCase()}[_.]`).test(low);
      if (hit && !/director|nonprofit|np\b|hopb_|_nonprofit|nonstock|_np|^..\.txt$/i.test(f) || (hit && /condo|cic|hoa|poa|lien|planned|27|3315|5315|339|1123|3_16|3_21|34_35|34_08|14_204|21gc|ley129|43_15|57_8|209/i.test(f))) out.push(path.join(d, f));
    }
  }
  // 联网下载的页面只认讲本辖区的：搜索常拿别州的页面凑数（12-21 缅因目录里存的是宾州法、马萨诸塞摘到的是未通过的议案）。
  const wd = path.join(LAW, 'web', slug); if (fs.existsSync(wd)) for (const f of fs.readdirSync(wd)) if (f.endsWith('.txt') && aboutHere(name, path.join(wd, f))) out.push(path.join(wd, f));
  return [...new Set(out)];
}
const NAME_RE = (name) => new RegExp(name === 'U.S. Virgin Islands' ? 'Virgin Islands' : name === 'District of Columbia' ? 'District of Columbia|D\\.C\\. Code' : name.replace(/ /g, '\\s+'), 'i');
// 同一份原文已经存在别的辖区名下就不收（2026-12-22：下载的 PDF 都写进同一个 _t.pdf，几路同时跑互相覆盖，爱达荷、艾奥瓦、路易斯安那、新泽西的文件里存的全是夏威夷公寓法）。
const bodyOf = (t) => t.replace(/^SOURCE:[\s\S]*?\n\n/, '').replace(/\s+/g, ' ').trim().slice(0, 20000);
function storedElsewhere(file, text) {
  const mine = path.basename(path.dirname(file)), want = bodyOf(text), web = path.join(LAW, 'web');
  if (want.length < 2000) return '';
  for (const d of fs.readdirSync(web)) { if (d === mine || !fs.statSync(path.join(web, d)).isDirectory()) continue; for (const f of fs.readdirSync(path.join(web, d))) if (f.endsWith('.txt') && bodyOf(fs.readFileSync(path.join(web, d, f), 'utf8')) === want) return d; }
  return '';
}
/** 早先已经存错的：同一份原文放在几个辖区名下时，只留原文里提到自己州名最多的那一份，其余删掉，下次按网址重新下载。返回删掉的文件。 */
function dropMisfiled() {
  const web = path.join(LAW, 'web'), groups = new Map(), nameOf = Object.fromEntries(Object.keys(ST).map((n) => [n.toLowerCase().replace(/[. ]+/g, '-').replace('u-s-', ''), n])), gone = [];
  for (const d of fs.readdirSync(web)) { if (!fs.statSync(path.join(web, d)).isDirectory()) continue; for (const f of fs.readdirSync(path.join(web, d))) { if (!f.endsWith('.txt')) continue; const file = path.join(web, d, f), t = fs.readFileSync(file, 'utf8'), k = bodyOf(t); if (k.length < 2000) continue; if (!groups.has(k)) groups.set(k, []); groups.get(k).push({ d, file, n: (t.replace(/^SOURCE:[\s\S]*?\n\n/, '').match(new RegExp(NAME_RE(nameOf[d] || d).source, 'gi')) || []).length }); } }
  for (const g of groups.values()) { if (new Set(g.map((x) => x.d)).size < 2) continue; const best = Math.max(...g.map((x) => x.n)); for (const x of g) if (x.n < best) { fs.rmSync(x.file, { force: true }); gone.push(path.relative(web, x.file)); } }
  return gone;
}
const BILL = /\/bills?\/(?!(\d{4}\/)?mca\b)|billtext|\/bill_?status|legiscan|\bproposed\b/i; // 蒙大拿法典本身放在 /bills/mca/ 下，不是议案
function aboutHere(name, file) {
  const head = fs.readFileSync(file, 'utf8').slice(0, 8000);
  const src = (head.match(/^SOURCE: (\S+)/m) || [])[1] || '';
  if (!src) return true; // 早年手工下载、没有来源头的文件照旧信任
  if (BILL.test(src)) return false; // 议案不是法律
  // 只看正文：文件头的 FOUND-BY 行是我们自己写的搜索问句，里面本来就有辖区名（2026-12-21 爱达荷目录里存的“T55CH32.pdf”其实是夏威夷 514B，
  // 美属萨摩亚目录里存的是阿拉斯加 34.08，都因为文件头带着辖区名被当成本辖区的法）。
  const body = head.replace(/^(SOURCE|DOWNLOADED|FOUND-BY):.*\n/gm, '');
  // 网址本身是别州议会网站的（akleg.gov 是阿拉斯加、azleg.gov 是亚利桑那……），不论正文写什么都不是本辖区的法。
  let host = ''; try { host = new URL(src).hostname.replace(/^www\./, ''); } catch {}
  const code = (host.match(/^([a-z]{2})(?:leg|legis|legislature|revisor)/) || [])[1];
  if (code && Object.values(ST).some((c) => c.toLowerCase() === code) && code !== ST[name].toLowerCase()) return false;
  if (NAME_RE(name).test(body)) return true;
  // 正文没写本辖区名的官方页很常见（北达科他、德州的条文页只写章号），照旧收；正文里写着别的辖区名、却没写本辖区的，才是存错了。
  // 顺带提到别州一两次的正常（俄克拉何马、艾奥瓦的法典偶尔提到邻州），反复出现别州名才算存错。
  const n = (o) => (body.match(new RegExp(NAME_RE(o).source, 'gi')) || []).length;
  return !Object.keys(ST).some((o) => o !== name && !name.includes(o) && n(o) >= 3);
}
function windows(text, kw, pad = 700, max = 36000) {
  const t = text.replace(/\s+/g, ' '); const spans = [];
  for (const m of t.matchAll(kw)) { const a = Math.max(0, m.index - pad), b = Math.min(t.length, m.index + pad); if (spans.length && a <= spans[spans.length - 1][1]) spans[spans.length - 1][1] = b; else spans.push([a, b]); }
  let s = spans.map(([a, b]) => t.slice(a, b)).join(' … '); return s.slice(0, max);
}
function promptFor(name, topic, body) {
  return `You are extracting statute text. Below are excerpts from ${name} statutes (from several files). Task: list every sentence that states ${topic.ask}\nRules: copy each sentence EXACTLY, character for character, from the excerpts; do not paraphrase, shorten or combine; also give the section number if it appears near the sentence. If nothing qualifies return an empty list.\nReturn JSON only: {"quotes":[{"file":"<file name>","section":"<section number or empty>","sentence":"<exact sentence>"}]}\n\n${body}`;
}
function squash(s) { return String(s).replace(/[\s§]+/g, ''); }
const lunaBody = (p) => ({ model: 'openai/gpt-6-luna', messages: [{ role: 'user', content: p.prompt }], response_format: { type: 'json_object' } });
/** 条文常分成 (a)(1) 几项，模型只摘到冒号前半句或其中一项。补全到前后两个句号之间，仍是原文，一字不改
 *  （2026-12-23 内华达 118A.260：“应书面告知：(a) 姓名和地址…”，前半句里没有“姓名”，核对考题因此挂过）。 */
function whole(s, all) {
  let a = all.indexOf(s), b = a + s.length;
  if (/^(\(|[a-z])/.test(s)) { const from = Math.max(0, a - 500); const cut = all.slice(from, a).search(/\.\s(?!.*\.\s)/); if (cut >= 0) a = from + cut + 2; }
  if (!/[.!?]["')]*$/.test(s)) { const m = all.slice(b, b + 700).match(/^[\s\S]*?[a-z)]\.(?=\s|$)/); if (m) b += m[0].length; }
  return all.slice(a, b).trim();
}
function finish(p, content) {
  const files = p.files.map((f) => path.basename(f));
  if (content == null) return { name: p.name, files, error: 'no answer' };
  let q = []; try { q = JSON.parse(content).quotes || []; } catch { return { name: p.name, files, kept: [], dropped: 0, note: 'bad json' }; }
  const all = Object.values(p.sources).join(' ');
  const kept = [], dropped = [];
  for (const x of q) { const s = norm(String(x.sentence || '')); if (s.length > 20 && all.includes(s)) kept.push({ ...x, sentence: whole(s, all) }); else dropped.push({ ...x, sentence: s }); }
  return { name: p.name, files, kept, dropped: dropped.length };
}
// ===== 兜底：本地没搜到就自动联网搜（perplexity/sonar 经网关），把引用的网页下载成本地文件并写日志，再重新摘句 =====
const LOG = path.join(LAW, 'web', '_log.jsonl');
const BLOCKED_HOST = /justia\.com|paclii\.org|findlaw\.com|casetext\.com/; // 这些站对程序有人机验证，不去碰（findlaw 只能用内置浏览器，程序里跳过）
function strip(html) { return html.replace(/<(script|style)[\s\S]*?<\/\1>/g, ' ').replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/[ \t]+/g, ' ').replace(/\n\s*\n+/g, '\n'); }
const EDGE = process.env.CHROME_PATH || (process.platform === 'win32' ? 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe' : '/opt/pw-browsers/chromium');
const CHALLENGE = /Just a moment|cf-chl|challenge-platform|Attention Required|Verify you are human/i;
async function viaFetch(u) {
  try { const r = await fetch(u, { headers: { 'user-agent': 'Mozilla/5.0' }, signal: AbortSignal.timeout(40000), redirect: 'follow' }); if (!r.ok) return { err: r.status };
    const ct = r.headers.get('content-type') || ''; const buf = Buffer.from(await r.arrayBuffer());
    if (/pdf/.test(ct) || u.toLowerCase().split('?')[0].endsWith('.pdf')) { const tmp = path.join(OUT, `_t-${process.pid}-${Math.random().toString(36).slice(2)}.pdf`); fs.writeFileSync(tmp, buf); try { return { text: execSync(`pdftotext -layout "${tmp}" -`, { encoding: 'utf8', maxBuffer: 1e8 }) }; } catch { return { err: 'pdf' }; } finally { fs.rmSync(tmp, { force: true }); } }
    const html = buf.toString('utf8'); if (CHALLENGE.test(html.slice(0, 4000))) return { err: 'captcha' };
    return { text: strip(html) }; } catch (e) { return { err: String(e).slice(0, 60) }; }
}
async function viaBrowser(u) { // 无头 Edge：异步执行（原来 execSync 会卡住整个程序，24 路并发全被串行）；遇到人机验证页不绕过
  if (!fs.existsSync(EDGE)) return { err: 'no browser' };
  try {
    const { stdout } = await execFileP(EDGE, ['--headless', '--disable-gpu', '--no-sandbox', '--virtual-time-budget=8000', '--dump-dom', u], { timeout: 35000, maxBuffer: 1e8, windowsHide: true });
    if (CHALLENGE.test(stdout.slice(0, 4000))) return { err: 'captcha' };
    return { text: strip(stdout) };
  } catch (e) { return { err: 'browser ' + String(e).slice(0, 40) }; }
}
async function viaArchive(u) { // 网页档案馆里的旧版本（官方站现在拒绝程序时，旧版常常还在）
  try { const r = await fetch('https://archive.org/wayback/available?url=' + encodeURIComponent(u), { signal: AbortSignal.timeout(30000) }); const j = await r.json(); const c = j?.archived_snapshots?.closest; if (!c?.available) return { err: 'no archive' };
    const x = await viaFetch(c.url); return x.text ? { text: x.text, via: c.url } : x; } catch (e) { return { err: 'archive ' + String(e).slice(0, 40) }; }
}
async function fetchPage(u) {
  const steps = []; let p = await viaFetch(u); steps.push('fetch:' + (p.err || 'ok'));
  if (p.text && p.text.length >= 1200) return { ...p, steps };
  if (p.err !== 'captcha' && p.err !== 404 && p.err !== 410 && !p.text) { const b = await viaBrowser(u); steps.push('browser:' + (b.err || 'ok')); if (b.text && b.text.length >= 3000) return { ...b, steps }; }
  const a = (p.err === 404 || p.text) ? { err: 'skip' } : await viaArchive(u); steps.push('archive:' + (a.err || 'ok')); if (a.text && a.text.length >= 3000) return { ...a, steps };
  return { err: steps.join(' | '), steps };
}
export { HERE, LAW, OUT, ST, TOPICS, norm, filesFor, storedElsewhere, dropMisfiled, NAME_RE, BILL, aboutHere, windows, promptFor, squash, lunaBody, finish, whole, LOG, BLOCKED_HOST, fetchPage };
