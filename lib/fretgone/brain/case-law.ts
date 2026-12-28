import { chineseLine } from "@/workers/gmail/talk-language.mjs";
// 别州的判例不能当本州的依据（2026-12-27 读帖 live-10 第 4 个：密苏里的人问，回话两次把弗吉尼亚最高法院的
// Foley v. Harris 当密苏里的引）。认出是哪州法院（联邦法院看它按哪州的法判），跟他的州对不上就在案名后注明；认不出也照实说。

// 英文名:中文名:判例引注里的缩写
const STATES = ("alabama:阿拉巴马:Ala\\.;alaska:阿拉斯加:Alaska;arizona:亚利桑那:Ariz\\.;arkansas:阿肯色:Ark\\.;california:加利福尼亚:Cal\\.;colorado:科罗拉多:Colo\\.;connecticut:康涅狄格:Conn\\.;delaware:特拉华:Del\\.;florida:佛罗里达:Fla\\.;georgia:佐治亚:Ga\\.;hawaii:夏威夷:Haw\\.;idaho:爱达荷:Idaho;illinois:伊利诺伊:Ill\\.;indiana:印第安纳:Ind\\.;iowa:爱荷华:Iowa;kansas:堪萨斯:Kan\\.;kentucky:肯塔基:Ky\\.;louisiana:路易斯安那:La\\.;maine:缅因:Me\\.;maryland:马里兰:Md\\.;massachusetts:马萨诸塞:Mass\\.;michigan:密歇根:Mich\\.;minnesota:明尼苏达:Minn\\.;mississippi:密西西比:Miss\\.;missouri:密苏里:Mo\\.;montana:蒙大拿:Mont\\.;nebraska:内布拉斯加:Neb\\.;nevada:内华达:Nev\\.;new hampshire:新罕布什尔:N\\.H\\.;new jersey:新泽西:N\\.J\\.;new mexico:新墨西哥:N\\.M\\.;new york:纽约:N\\.Y\\.;north carolina:北卡罗来纳:N\\.C\\.;north dakota:北达科他:N\\.D\\.;ohio:俄亥俄:Ohio;oklahoma:俄克拉荷马:Okla\\.;oregon:俄勒冈:Or\\.;pennsylvania:宾夕法尼亚:Pa\\.;rhode island:罗德岛:R\\.I\\.;south carolina:南卡罗来纳:S\\.C\\.;south dakota:南达科他:S\\.D\\.;tennessee:田纳西:Tenn\\.;texas:得克萨斯:Tex\\.;utah:犹他:Utah;vermont:佛蒙特:Vt\\.;virginia:弗吉尼亚:Va\\.;washington:华盛顿州:Wash\\.;west virginia:西弗吉尼亚:W\\. ?Va\\.;wisconsin:威斯康星:Wis\\.;wyoming:怀俄明:Wyo\\.;district of columbia:华盛顿特区:D\\.C\\.")
  .split(";").map((x) => x.split(":")).map(([name, zh, abbr]) => ({ name, zh, abbr, title: name.replace(/\b[a-z]/g, (c) => c.toUpperCase()).replace(" Of ", " of ") }));

/** 州的中文名；没有就用英文名。 */
export const stateZh = (name: string) => STATES.find((s) => s.name === name.toLowerCase())?.zh ?? name;

type State = (typeof STATES)[number];
/** 联邦法院、适用哪州法没认出来是 "federal"；联邦最高法院是 "us"（全国都管，不用注）。 */
type Court = { state: State; federal?: boolean } | "federal" | "us";

// 西弗吉尼亚排在弗吉尼亚前面认。
const NAMES = [...STATES].sort((a, b) => b.name.length - a.name.length);
const PATTERNS = NAMES.map((s) => {
  const en = s.title.replace("District of Columbia", "(?:District of Columbia|D\\.C\\.)"), not = s.name === "virginia" ? "(?<!West )" : "";
  return {
    state: s,
    applying: new RegExp(`\\bapply(?:ing|ies) ${not}(?:${en}|${s.abbr}) law|适用${s.zh}州?的?法`, "i"),
    federal: new RegExp(`\\b(?:[NSEWMC]\\.D\\.|D\\.) ?${s.abbr}`),
    court: new RegExp([
      `\\bSupreme (?:Judicial )?Court of ${not}${en}\\b`, `${not}\\b${en} (?:Supreme (?:Judicial )?Court|Court of (?:Special )?Appeals?|Appellate Court|state court)`,
      `\\bCourt of (?:Special )?Appeals of ${not}${en}\\b`, `/cases/${s.name.replace(/ /g, "-")}/`, `${not}${s.zh}州?(?:最高|上诉|中级)?法院`,
      // 判例汇编的引法：223 Va. 20；(Mo. App. 1999)。
      `\\b\\d{1,4} ${s.abbr}(?: App\\.)?(?: ?[2-5]d)? \\d{1,4}\\b`, `[(（]${not}${s.abbr}(?: Ct\\.)?(?: App\\.)?(?: Div\\.)?,? (?:19|20)\\d\\d`,
    ].join("|")),
  };
});
const US = /\b\d{1,4} U\.S\. \d|\b(?:United States|U\.S\.) Supreme Court|Supreme Court of the United States|(?:美国|联邦)最高法院/;
const FEDERAL = /\bF\.(?: ?(?:2d|3d|4th))? \d|\bF\. ?Supp\.|\b\d+(?:st|nd|rd|th) Cir\.|\bU\.S\. (?:District Court|Court of Appeals)|联邦(?:地区|巡回|上诉|地方)/;

function courtIn(text: string): Court | undefined {
  const first = (key: "applying" | "federal" | "court") => PATTERNS.map((p) => ({ state: p.state, at: text.search(p[key]) })).filter((p) => p.at >= 0).sort((a, b) => a.at - b.at)[0]?.state;
  const applied = first("applying") ?? first("federal");
  if (applied) return { state: applied, federal: true };
  if (US.test(text)) return "us";
  if (FEDERAL.test(text)) return "federal";
  const state = first("court");
  return state ? { state } : undefined;
}

const PARTY = "[A-Z][\\w'’&.\\-]*";
const CASE = new RegExp(`\\b(${PARTY}(?: (?:of |the |and |& )?${PARTY}){0,5}),? (?:v|vs)\\.? (${PARTY}(?:,? (?:of |the |and |& )?${PARTY}){0,5})`, "g");
// 案名后面跟着的引注和年份，注明放在它后面。
const CITE_TAIL = /^(?:[*_]{1,2})?(?:,? \d{1,4} [A-Z][A-Za-z.]*(?: ?[2-5]d| App\.)? \d{1,4})*(?: ?[(（][^()（）]{0,40}[)）])?(?:[*_]{1,2})?/;
const NOTED = /^\s*[（(][^（()）]*(?:只作参考|for reference only)/;

/** 案名往后到下一个案名为止的那一截，加上前面一点（网页标题、网址在前面）。 */
const around = (text: string, at: number, length: number) => {
  const after = text.slice(at + length, at + length + 220).split(/ vs?\.? (?=[A-Z])/)[0];
  return [after, text.slice(Math.max(0, at - 160), at)];
};

function courtOf(name: string, key: string, text: string, at: number, material: string): Court | undefined {
  // 读到的材料说了算：回话里“密苏里法院说过”正是要查的那句话。
  for (let i = material.indexOf(key); i >= 0; i = material.indexOf(key, i + 1)) {
    for (const piece of around(material, i, key.length)) {
      const court = courtIn(piece);
      if (court) return court;
    }
  }
  return courtIn(text.slice(at + name.length, at + name.length + 80));
}

function note(court: Court | undefined, home: State, zh: boolean): string {
  if (court === "us" || (court && court !== "federal" && court.state === home)) return "";
  if (court === "federal") return zh ? "（联邦法院的判例，适用哪州的法我没核实，只作参考）" : " (a federal case; which state's law it applied is not verified, so for reference only)";
  if (!court) return zh ? "（这个判例是哪个州的我没核实，只作参考）" : " (which state's court decided it is not verified, so for reference only)";
  if (court.federal) return zh ? `（联邦法院按${court.state.zh}州法判的，只作参考）`.replace("州州", "州") : ` (a federal case applying ${court.state.title} law, for reference only)`;
  return zh ? `（这是${court.state.zh}州的判例，只作参考）`.replace("州州", "州").replace("特区州", "特区") : ` (a ${court.state.title} case, for reference only)`;
}

/** 回话和信里的案名后面注明是哪州的。home 是他的州（小写英文名）；不知道就不动。material 只在文里有案名时才备。 */
export function markCases(text: string, material: () => string, home: string | undefined): string {
  const his = STATES.find((s) => s.name === home);
  if (!his) return text;
  const found = [...text.matchAll(CASE)];
  if (!found.length) return text;
  const read = material();
  const seen = new Set<string>();
  let out = "", from = 0;
  for (const m of found) {
    const first = m[1].split(" ").at(-1)!, second = m[2].split(/[ ,]/)[0].replace(/\.$/, ""), key = `${first} v. ${second}`;
    if (seen.has(key)) continue;
    seen.add(key);
    const end = m.index + m[0].length;
    const stop = end + CITE_TAIL.exec(text.slice(end))![0].length;
    if (NOTED.test(text.slice(stop))) continue;
    // 这一行用什么语言就用什么语言注。
    const line = text.slice(text.lastIndexOf("\n", m.index) + 1).split("\n")[0];
    const court = courtOf(m[0], key, text, m.index, read.replace(/ vs?\.? (?=[A-Z])/g, " v. "));
    const added = note(court, his, chineseLine(line));
    if (!added) continue;
    out += text.slice(from, stop) + added;
    from = stop;
  }
  return out + text.slice(from);
}
