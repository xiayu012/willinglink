import { MEETING_STATES } from "@/workers/gmail/special-meeting-states.mjs";

// 长的州名先认，免得把 West Virginia 认成 Virginia。
const STATE_NAMES = new RegExp(`\\b(${[...MEETING_STATES].sort((a: string, b: string) => b.length - a.length).join("|").replace(/\./g, "\\.")})(?![a-z])`, "gi");

// 缩写（2026-12-22：八帖实问，帖子写了 [MD]、“I'm in CA”，它引了马里兰法还反问哪个州）。
const CODES: Record<string, string> = Object.fromEntries(
  "AL Alabama|AK Alaska|AZ Arizona|AR Arkansas|CA California|CO Colorado|CT Connecticut|DE Delaware|FL Florida|GA Georgia|HI Hawaii|ID Idaho|IL Illinois|IN Indiana|IA Iowa|KS Kansas|KY Kentucky|LA Louisiana|ME Maine|MD Maryland|MA Massachusetts|MI Michigan|MN Minnesota|MS Mississippi|MO Missouri|MT Montana|NE Nebraska|NV Nevada|NH New Hampshire|NJ New Jersey|NM New Mexico|NY New York|NC North Carolina|ND North Dakota|OH Ohio|OK Oklahoma|OR Oregon|PA Pennsylvania|RI Rhode Island|SC South Carolina|SD South Dakota|TN Tennessee|TX Texas|UT Utah|VT Vermont|VA Virginia|WA Washington|WV West Virginia|WI Wisconsin|WY Wyoming"
    .split("|")
    .map((x) => [x.slice(0, 2), x.slice(3)] as const)
    .filter(([, name]) => (MEETING_STATES as readonly string[]).includes(name)),
);
// 只认明显是州的写法，而且必须大写：[MD]；“in CA”；“Austin, TX”。
const SHORT = [
  /\[\s*([A-Z]{2})\s*\]/g,
  /\b(?:[Ii]n|[Ff]rom)\s+([A-Z]{2})\b(?!['’&-])/g,
  /\b(?!Unit\b|Apt\b|Lot\b)[A-Z][a-z]+,\s*(?!MD\b|PA\b|MS\b)([A-Z]{2})\b(?!['’&-])/g,
  // “Jane Doe, MD”是医生，“Becker, PA”是律所：这几个要说“在某城”，或者后面有邮编。
  /\b(?:[Ii]n|[Nn]ear|[Ff]rom|[Oo]utside|[Aa]round) (?:[A-Z][\w.'-]* ){0,2}[A-Z][\w.'-]*,?\s+([A-Z]{2})\b(?!['’&-])/g,
  // “on an NC HOA Condo Board”“our VA townhouse”（2026-12-24 读帖 uz6do5）。NE 在这里多半是“东北”，不认。
  /(?<![\w.])(?!NE\b)([A-Z]{2})\s+(?:HOA|[Cc]ondo(?:minium)?s?|[Tt]own(?:home|house)s?|[Hh]omeowners?)\b/g,
];
// “in OR out”“in LA”（洛杉矶）“in ID”这类本身是词或别的意思：只在方括号里才算州。
const WORDS = new Set(["IN", "OR", "OK", "HI", "ME", "LA", "ID"]);

// 只说了城市（2026-12-23，13or285：他写“near Boston 的三户公寓”，它还反问在哪个州）。
// 只收全美一说就知道在哪州的大城市，重名多的（Portland、Columbus、Aurora、Kansas City）不收；
// 而且要说的是他自己的楼或“我们住在”，“另一位业主搬去了 Miami”不算。写明了州就听州的。
const CITIES: Record<string, string> = {
  Boston: "massachusetts", Chicago: "illinois", "Los Angeles": "california", "San Diego": "california", "San Francisco": "california", "San Jose": "california", Sacramento: "california", Houston: "texas", Dallas: "texas", Austin: "texas", "San Antonio": "texas", "Fort Worth": "texas",
  Phoenix: "arizona", Tucson: "arizona", Seattle: "washington", Denver: "colorado", Atlanta: "georgia", "Las Vegas": "nevada", Miami: "florida", Orlando: "florida", Tampa: "florida", Philadelphia: "pennsylvania", Pittsburgh: "pennsylvania",
  Minneapolis: "minnesota", Milwaukee: "wisconsin", Baltimore: "maryland", Detroit: "michigan", "New Orleans": "louisiana", "Salt Lake City": "utah", Honolulu: "hawaii", Charlotte: "north carolina", Raleigh: "north carolina", Nashville: "tennessee", Indianapolis: "indiana", "New York City": "new york", Brooklyn: "new york",
  "Virginia Beach": "virginia", "Oklahoma City": "oklahoma",
};
const HOME_CITY = new RegExp(`(?:\\b(?:[Mm]y|[Oo]ur|[Aa]n?|[Tt]he|[Tt]his)\\b[^.!?\\n]{0,40}\\b(?:condos?|condominiums?|HOA|association|building|community|complex|townhouses?|townhomes?|triple[- ]decker|subdivision)|\\b(?:[Ww]e|I)(?:['’](?:re|m)| are| am| live| own)(?: located)?)(?: (?:just|right))? (?:in|near|outside|around|outside of|north of|south of)(?: (?:downtown|greater|the))? (${Object.keys(CITIES).join("|")})\\b`, "g");

// “I live in a Chicago condo”“our Seattle townhouse”：城市放在房子前面当形容词（2026-12-24 读帖抽查：芝加哥公寓仍被反问在哪个州）。
const CITY_HOME = new RegExp(`(?:\\b(?:[Mm]y|[Oo]ur)|\\b(?:[Ww]e|I)(?:['’](?:re|m)| are| am)? (?:live|own|rent|have|bought)(?: in)? an?)(?: [\\w-]+){0,2}? (${Object.keys(CITIES).join("|")})(?: [\\w-]+){0,2}? (?:condos?|condominiums?|apartment|HOA|building|complex|townhouses?|townhomes?|co-?op)\\b`, "g");

// 中文说的州（2026-12-26：他写“加州的公寓”“新泽西的公寓”，代码一直当他没说州，按州给的法条和功能都对不上）。
const ZH_STATES = ("Alabama 阿拉巴马|Alaska 阿拉斯加|Arizona 亚利桑那|Arkansas 阿肯色|California 加州 加利福尼亚|Colorado 科罗拉多 科州|Connecticut 康涅狄格 康州|Delaware 特拉华|Florida 佛州 佛罗里达|Georgia 佐治亚 乔治亚|Hawaii 夏威夷|Idaho 爱达荷|Illinois 伊利诺伊 伊州|Indiana 印第安纳|Iowa 爱荷华|Kansas (?<!阿)堪萨斯|Kentucky 肯塔基|Louisiana 路易斯安那|Maine 缅因|Maryland 马里兰 马州|Massachusetts 马萨诸塞 麻州 麻省|Michigan 密歇根 密西根|Minnesota 明尼苏达 明州|Mississippi 密西西比|Missouri 密苏里|Montana 蒙大拿|Nebraska 内布拉斯加|Nevada 内华达|New Hampshire 新罕布什尔|New Jersey 新泽西 新州|New Mexico 新墨西哥|New York 纽约|North Carolina 北卡|North Dakota 北达科他|Ohio 俄亥俄|Oklahoma 俄克拉|Oregon 俄勒冈 俄州|Pennsylvania 宾夕法尼亚 宾州|Rhode Island 罗德岛|South Carolina 南卡|South Dakota 南达科他|Tennessee 田纳西|Texas 德州 得州 德克萨斯 得克萨斯|Utah 犹他|Vermont 佛蒙特|Virginia (?<!西)弗吉尼亚 维州|Washington 华盛顿州 华州|West Virginia 西弗吉尼亚|Wisconsin 威斯康星 威州|Wyoming 怀俄明")
  .split("|").map((x) => { const at = x.search(/[^A-Za-z ]/), name = x.slice(0, at).trim(); return [name.toLowerCase(), new RegExp(x.slice(at).split(" ").join("|"))] as const; });

// 有邮编的（“FL 33101”）最准，本身是词的那几个缩写也认。
const ZIPPED = /\b([A-Z]{2})\s+\d{5}(?:-\d{4})?\b/g;
// 大城市后面直接跟缩写，没有逗号（“Austin TX”）：两样对得上才算。
const CITY_CODE = new RegExp(`\\b(${Object.keys(CITIES).join("|")}),?\\s+([A-Z]{2})\\b`, "g");

// 光有一个州名不算（2026-12-28：主席叫 Virginia Cole、住在 Washington Street，都被当成说了州，查错了法）：前后要有“在”“某城，”“的公寓、的法律”这类字。
/** 也是人名、姓、街名的几个，要更严。 */
const ALSO_NAMES = new Set(["virginia", "georgia", "washington", "montana"]);
const STREET = /^\s+(?:st|street|ave|avenue|rd|road|blvd|boulevard|dr|drive|ln|lane|ct|court|pl|place|way|ter|terrace|cir|circle|pkwy|parkway|hwy|highway|sq|square|park|heights|pacific)\b/i;
const HOME_WORD = "HOAs?|POAs?|COAs?|condos?|condominiums?|co-?ops?|town(?:home|house)s?|homes?|house|homeowners?['’]?s?|owners?['’]?|residents?|property|community|association|planned|subdivision|suburbs?|laws?|statutes?|state|code|civil|corporations?|supreme|courts?|attorney general|legislature|stat\\b|§";
const FOLLOWED = new RegExp(`^(?:['’]s)?\\s+(?:${HOME_WORD})(?![a-z])`, "i");
const PLACE_WORD = "(?:(?:sunny|central|north|south|east|west|northern|southern|eastern|western|upstate|coastal|suburban|rural|the state of|the commonwealth of|the)\\s+)*";
const INSIDE = new RegExp(`\\b(?:in|within|throughout|across|state of|commonwealth of|northern|southern|central|upstate|eastern|western)\\s+${PLACE_WORD}$`, "i");
const FROM = new RegExp(`\\bfrom\\s+${PLACE_WORD}$`, "i"), WE_FROM = new RegExp(`(?:\\b(?:am|are|writing|hi|hello|hey|greetings|here)|['’](?:m|re))\\s+from\\s+${PLACE_WORD}$`, "i");
const IS = /(?:\bit['’]?s|\bit is|\bwe['’]?re|\bwe are|\bi['’]?m|\bi am|\bstate(?: is|:)?|\blocation:?|\bhome is|\band|\bor)\s+$/i;
const IN_CITY = /\b(?:in|near|from|of|outside|around|at)\s+(?:[A-Z][\w.'-]*\s+){0,2}[A-Z][\w.'-]*,\s*$/;
const ENDS = /^\s*(?:$|[.;:!?)\]\n,/|–—-]|\d{5}|USA?\b)/;
/** 大写开头的词紧跟着，多半是一个人名、街名、牌子；这些除外（“in Florida My HOA…”）。 */
const NAME_AFTER = new RegExp(`^\\s+(?!(?:${HOME_WORD}|I|We|My|Our|Your|The|They|It|He|She|His|Her|And|But|So|If|Is|Has|What|How|Can|Do|Does|Who|When|Why|Where|This|That|There|Board|Management)(?![a-z]))[A-Z][a-z]`);
function sure(before: string, name: string, after: string): string[] {
  if (name === "washington" && /^,?\s*D\.?\s?C\b/i.test(after)) return ["district of columbia"];
  if (STREET.test(after) || NAME_AFTER.test(after)) return [];
  const person = ALSO_NAMES.has(name), line = before.slice(before.lastIndexOf("\n") + 1), ok =
    FOLLOWED.test(after) || (!/^['’]s\b/.test(after) && (INSIDE.test(before) || IN_CITY.test(before) || (person ? WE_FROM : FROM).test(before)
      || /[([]\s*$/.test(before) && /^\s*[)\]]/.test(after)
      || !person && (IS.test(before) || (/^\W*$/.test(line) || /\b[A-Z][\w.'-]*,\s*$/.test(line)) && ENDS.test(after))
      || /\b(?:County|City|Beach|Springs|Falls|Heights),\s*$/.test(line) || /\b\d+ [A-Z][^\n.!?]*, [A-Z][\w.' -]*,\s*$/.test(line)
      || /[A-Z][\w.'-]*,\s*$/.test(before) && /^,?\s*\d{5}/.test(after)));
  // 整段只有这一个词：答的就是“在哪个州”。
  return ok || (!before.trim() && !after.replace(/\W/g, "")) ? [name] : [];
}
/** 他自己的话里说得准的州（小写）。说不准的不算：由 AI 自己从话里读，在工具里填。 */
export const stateNamed = (text: string) => {
  const named = statesWritten(text);
  return named.length ? named : [...new Set([...text.matchAll(HOME_CITY), ...text.matchAll(CITY_HOME)].map((m) => CITIES[m[1]]))];
};
const inChinese = (text: string) => (/[\u4e00-\u9fff]/.test(text) ? ZH_STATES.filter(([, re]) => re.test(text)).map(([name]) => name) : []);
const statesWritten = (text: string) => [
  ...new Set([
    ...[...text.matchAll(STATE_NAMES)].flatMap((m) => sure(text.slice(Math.max(0, m.index - 80), m.index), m[1].toLowerCase(), text.slice(m.index + m[0].length, m.index + m[0].length + 60))),
    ...inChinese(text),
    ...[...text.matchAll(ZIPPED)].flatMap((m) => (CODES[m[1]] ? [CODES[m[1]].toLowerCase()] : [])),
    ...[...text.matchAll(CITY_CODE)].flatMap((m) => (CODES[m[2]]?.toLowerCase() === CITIES[m[1]] ? [CITIES[m[1]]] : [])),
    ...SHORT.flatMap((re, n) => [...text.matchAll(re)].filter((m) => CODES[m[1]] && (n === 0 || !WORDS.has(m[1]))).map((m) => CODES[m[1]].toLowerCase())),
  ]),
];

/** 他的话里有没有这个州的影子：名字、缩写、那里的大城市。只用来核对 AI 填的州是不是从他话里读来的，不用来认州。 */
export const mentions = (text: string, name: string): boolean => {
  const low = name.toLowerCase(), code = Object.keys(CODES).find((c) => CODES[c].toLowerCase() === low);
  return new RegExp(`\\b${low.replace(/\./g, "\\.")}\\b`, "i").test(text) || Boolean(code && !WORDS.has(code) && new RegExp(`\\b${code}\\b`).test(text)) || inChinese(text).includes(low) || Object.keys(CITIES).some((c) => CITIES[c] === low && text.includes(c));
};

/** 我们自己写的提醒里点了哪几个州：光有州名也算。他的话不用这个。 */
export const statesListed = (text: string) => [...new Set([...[...text.matchAll(STATE_NAMES)].map((m) => m[1].toLowerCase()), ...stateNamed(text)])];
