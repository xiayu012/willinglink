// 很多州 HOA 和公寓是两部法，说不清时两段都印。用户说了自己住哪一种，就只留那一段（2026-12-22：写了独栋 HOA 的人，信里还印着公寓法）。
export type HomeKind = "hoa" | "condo" | "";

export function homeKind(said: string): HomeKind {
  // “houses, not condos”：否定的那一种不算提到（2026-12-23 俄勒冈实测，独栋被记成公寓）。
  const not = /\b(not|isn'?t|aren'?t|no) (in )?(an? )?(condo(minium)?s?|town ?ho(me|use)s?|single[- ]family)\b|(不是|非)(公寓|独栋|联排)/gi;
  const denied = said.match(not)?.join(" ") ?? "";
  said = said.replace(not, " ");
  // 联排样子的公寓（“five-unit townhouse condominium”、“townhouse … condominium association”）：产权是公寓就归公寓法管（2026-12-23 迈阿密海滩帖）。
  if (/\btown ?ho(me|use)s? (style )?condo(s|minium|miniums)?\b|联排公寓/i.test(said) || (/\btown ?ho(me|use)/i.test(said) && /\bcondo(minium)? association\b/i.test(said))) return "condo";
  const condo = /\bcondo(s|minium|miniums)?\b|公寓/i.test(said);
  const house = (!condo && /condo|公寓/i.test(denied) && /\bhouses?\b/i.test(said)) || /single[- ]family|\bSFH\b|town ?ho(me|use)|planned communit(y|ies)|独栋|联排/i.test(said)
    // “新开发的 subdivision”：没提公寓时就是独栋小区（2026-12-23 印第安纳帖，信里还印着公寓法）。
    || (!condo && /\bsubdivision\b/i.test(said));
  return condo === house ? "" : condo ? "condo" : "hoa";
}

const CONDO = /^If (instead )?this is a condominium/;
const OTHER = /^If (this is an? (planned community|homeowners|property owners|common[- ]interest|association governed)|this community is governed)/;

export function onlyTheirKind(body: string, kind: unknown) {
  if (kind !== "hoa" && kind !== "condo") return body;
  const paragraphs = body.split("\n\n")
    // 佛州第 720 章只管业主协会、第 718 章只管公寓：他说了是哪种，另一章的段落哪怕只有一段也删（2026-12-23 公寓的信印了第 720 章）。
    .filter((p) => !(kind === "condo" && /^If this is a homeowners. association governed by Florida Statutes chapter 720/.test(p)) && !(kind === "hoa" && /^If this is a condominium governed by Florida Statutes chapter 718/.test(p)));
  body = paragraphs.join("\n\n");
  // 只有两种都在时才删：只有一段的信照旧，免得把唯一的法条删掉。
  if (!paragraphs.some((p) => CONDO.test(p)) || !paragraphs.some((p) => OTHER.test(p))) return body;
  return paragraphs
    .filter((p) => (kind === "hoa" ? !CONDO.test(p) : !OTHER.test(p)))
    .map((p) => p.replace(/^If instead this is/, "If this is"))
    .join("\n\n");
}

/**
 * 说话的人是租客，不是业主（2026-12-23 内华达四个室友租房帖）：给业主写的信里“我的账户”“我的房子归不归协会”都不成立。
 * 只认他明说租的是住处的；业主把房子租出去、另外租车位或会所的不算。拿不准就当业主。
 */
const OWNER = /\b(my|our) (tenants?|renters?)\b|\b(i|we)( am| are|'m|'re) (the |an? )?((home|unit|condo)?owners?|landlords?)\b|\b(i|we) own (the|a|an|my|our|this)\b|我们?是(业主|房东)|租给/i;
const RENTER = [
  /\b(my|our) landlord\b|\bsigned (the|our|my|a) lease\b/i,
  /\b(i|we)( am|'m| are|'re) (all |both |just |only |currently )?(an? )?(tenants?|renters?)\b/i,
  // “我和太太在出租自己的房子”也写 renting our house，所以宾语是 my / our 的、过去式的都不认。
  /\b(i|we)( am| are|'m|'re)?( just| only| currently| also)? rent(ing)? (a|an|the|this|one of the) ([\w-]+ ){0,3}(house|home|townho(me|use)|condo|apartment|unit|room|place|duplex)\b(?! out\b)/i,
  /\b(i|we)( am| are|'m|'re)?( just| only| currently| also)? rent(ing)?( (here|from|through|in)\b|[.,;)])/i,
  /我们?是租客|我们?租(了|的|住)|我们?的?房东/,
];
export function isRenter(said: string): boolean {
  const s = said.replace(/\u2019/g, "'");
  return !OWNER.test(s) && !/\brent(ed|ing|s)?( \w+){0,3} out\b|\b(rent|renting|lease|leasing)( \w+){0,4} to (a|an|my|our|the|some)\b/i.test(s) && RENTER.some((r) => r.test(s));
}

// 只管一种房子的法（按来源网址认）。两种都管的共同利益法（内华达 116、科罗拉多 38-33.3 等）不在里面，照用。
// 佛州网址写成 _720.303、0720.303、Chapter720，\b 认不出来，所以只看前后是不是数字（2026-12-23 读帖 1bec1co：公寓的信引了第 720 章）。
// 伊利诺伊 765 ILCS 160 名叫“共同利益社区”，但不管公寓。
const HOA_LAW = /homeowner|planned-communit|property-owners-association|chapter_?47f|illinois-common-interest-community-association|421j|cite=64\.38|(?<!\d)0?720(?!\d)/i;
const CONDO_LAW = /condominium(?!-and-common)|horizontal-property|unit-ownership|apartment-ownership|unit-property|chapter_?47c|cite=64\.34|(?<!\d)0?718(?!\d)/i;

/** 这段条文管不管他那种房子（2026-12-23 读帖 bx25n1：北卡公寓的信引了只管独栋小区的 47F-3-107）。没说住哪种就都留。 */
export function lawFits(url: string, kind: unknown) {
  if (kind !== "hoa" && kind !== "condo") return true;
  const hoa = HOA_LAW.test(url), condo = CONDO_LAW.test(url);
  return hoa === condo || (kind === "condo" ? condo : hoa);
}

/**
 * 说话的自己就是董事（2026-12-24 读帖 uz6do5：“I'm currently on an NC HOA Condo Board”，车里却是叫业主逼董事会的那几样）。
 * 只认他明说现在在董事会里；“以前当过”“不在董事会”的不算。
 */
const DIRECTOR = [
  /\b(?:i(?: am|'m|m| have been|'ve been| serve| sit)|as)\s+(?:(?:currently|also|now|newly|recently)\s+)?(?:serving\s+)?(?:on|a member of|a director (?:on|of))\s+(?:the|my|our|an?)\s+(?:(?!architectural\b|review\b|school\b|zoning\b)[\w-]+(?:'s)?\s+){0,3}board\b/i,
  /\b(?:i(?: am|'m|m)|as)\s+(?:(?:currently|also|now|newly|recently)\s+)?(?:an?|the|our)\s+(?:new(?:er)?\s+)?(?:(?:hoa|condo|association|board)\s+){0,2}(?:board member|director|president|vice[- ]president|treasurer|secretary)\b(?! of (?:a|an|my|the) (?:company|firm|business))/i,
  /^\W*new board member here\b/i,
  /(?:^|[.!?\n]\s*|\bi(?: have|'ve)?\s+)(?:(?:recently|just|finally)\s+)?(?:joined|got elected to|was elected to|was appointed to)\s+(?:a|the|my|our)\s+(?:(?:hoa|condo|association)\s+)?board\b/i,
  /我(?:现在)?是.{0,4}(?:董事|理事|业委会)/,
];
/** 同一届里的人冲着他来：把他排除在外、背着他办、不给他看。这时他和业主一样，要能逼董事会。 */
const AGAINST_HIM = [
  /\b(?:outvoted|the only (?:one|director|board member))\b|\b(?:against me|behind my back|without (?:me|my))\b|\b(?:fin|cit|su|threaten)(?:e|es|ed|ing|s)? me\b/i,
  /\b(?:other (?:directors|board members)|rest of the board|majority|president|treasurer|board|they)\b[^.!?\n]{0,80}(?:\bwithout (?:a|any) (?:board )?vote\b|\b(?:exclud\w+|lock\w* out|shut\w* out|cut\w* out|leav\w* out|left out) (?:of |from )?me\b|\b(?:exclud\w+|lock\w*|shut\w*|cut\w*|leav\w*|left|keep\w*|kept) me\b|\b(?:hid\w*|withh\w+|keep\w*|kept)\b[^.!?\n]{0,40}\bfrom me\b|\b(?:refus\w+ to|won't|will not) (?:(?:show|give|send|share with|tell|let) me\b|meet\b|(?:hold|call) (?:a|the) (?:meeting|election)\b))/i,
  /排挤我|瞒着我|不让我(?:看|参加)|针对我/,
];
export function directorUnopposed(said: string): boolean {
  const s = said.replace(/\u2019/g, "'");
  return DIRECTOR.some((r) => r.test(s)) && !AGAINST_HIM.some((r) => r.test(s));
}

/** 董事没被同事为难时不放进车里的：业主用来逼自己董事会的几样，和“少数派董事”那一样。 */
const AT_OWN_BOARD = new Set(["court-records", "binding-order", "injunctive-relief", "hold-meeting", "hold-election", "open-meetings", "director-record"]);
/** 这一样是给“看出有人拿协会的钱付私账”的董事的：他没说过这种事就不放。 */
const PRIVATE_SPENDING = /\b(?:personal|private)(?:-looking)? (?:expenses?|charges?|payments?|purchases?|bills?|use)\b|\b(?:embezzl\w*|stole|stolen|stealing|theft|subscriptions?|cash withdrawals?|his own|her own|their own (?:car|house|bills?))\b|私人|挪用|贪/i;
export function notForDirector(id: string, said: string): boolean {
  if (!directorUnopposed(said)) return false;
  return AT_OWN_BOARD.has(id) || (id === "missing-money" && !PRIVATE_SPENDING.test(said));
}

/**
 * 还没成交的买家（2026-12-23，1dvnhi5：合同签了、明天前可以退，网站却替他写“我是业主”的查账信）。
 * 查账、要储备金研究都是业主的权利，他用不了；卖房的人、已经住进来的人不算。拿不准就当业主。
 */
const BUYER = /\b(?:under contract (?:to buy|to purchase|on|for) |(?:i|we)(?: am|'m| are|'re|\u2019m|\u2019re)? (?:now |currently )?under contract\b|(?:made|make|making|put in|putting in|submitted|submitting) an offer\b|(?:thinking (?:of|about)|considering|about to|looking (?:at|to)|planning (?:on|to)|want to|before) (?:buy|buying|purchase|purchasing)\b|earnest money|(?:haven['\u2019]?t|have not|not yet) closed\b)/i;
const NOT_BUYER = /\b(?:sell|selling|sold|listed) (?:my|our)\b|\b(?:my|our) (?:buyers?|tenants?)\b|\b(?:the|a) buyer (?:wants|is|has|backed|made|asked)\b|\b(?:i|we)(?:['\u2019]ve| have)? (?:own|closed on|bought|purchased|moved in(?:to)?)\b|\b(?:i|we)(?: am|'m| are|'re) (?:on the board|the (?:owner|seller))/i;
export const isBuyer = (said: string): boolean => BUYER.test(said) && !NOT_BUYER.test(said);
/** 买家担心的是协会的钱，不是规矩。 */
export const worriedAboutMoney = (said: string): boolean => /\b(?:reserves?|reserve (?:fund|study)|special assessments?|underfunded|financials|deferred maintenance)\b/i.test(said);

/** 对方（邻居、那户业主）已经请了律师：不该再直接写给对方本人。 */
export const otherHasLawyer = (said: string) => /\b(neighbou?r|(home|unit )?owner|resident)['’]?s? (has )?(now )?(hired |retained |got(ten)? )?(an? )?(attorney|lawyer)\b|\b(letter|demand)\b[^.]{0,30}\bfrom (his|her|their|the (home)?owner['’]?s|the neighbou?r['’]?s) (attorney|lawyer)/i.test(said);

/** 他说的是“法定人数的 75%”，信里不能写成“75% 的会员”（2026-12-24 二十帖 997zis）。 */
export function quorumKept(body: string, said: string) {
  let out = body;
  for (const [, n] of said.matchAll(/\b(\d{1,3})\s*%[^.\n%]{0,30}\bquorum\b/gi)) out = out.replace(new RegExp(`\\b${n}% of (?:the )?(members|owners)\\b`, "g"), `${n}% of a $1\u2019 quorum`);
  return out;
}
