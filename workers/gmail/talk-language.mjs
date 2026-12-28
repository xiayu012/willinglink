// 说的是哪种话，只在这里认：网站 AI 和收信程序同用。返回 "en"、"zh"、"es"、"ja" 这类代码。
// 中文只认真的在写中文的：英文里夹一个中文名字、日文里的汉字都不算。

const HAN = /[\u3400-\u9fff]/g;
/** 一看字母就知道的。日文的假名另算，和汉字混着写。 */
const SCRIPTS = [['ko', /[\uac00-\ud7af]/g], ['ru', /[\u0400-\u04ff]/g], ['ar', /[\u0600-\u06ff]/g], ['he', /[\u0590-\u05ff]/g], ['hi', /[\u0900-\u097f]/g], ['th', /[\u0e00-\u0e7f]/g], ['el', /[\u0370-\u03ff]/g]];
/** 用拉丁字母的几种，数各自最常用、英文里没有的小词。 */
const SMALL = {
  es: 'no de la lo te se le esta ya si o el los las una que por para con mi mis su del es está estoy pero cómo qué sin sobre nos ha porque muy hay más yo tengo quiero puedo puede vecino gracias',
  fr: 'la de le les une des que pour avec mon ma mes est je nous vous il elle dans sur pas ne sont mais cette ce du au très été suis voisin merci',
  pt: 'os uma que para com meu minha não é estou mas seu sua do da de em ao dos das meus foi muito tenho quero você eles eu posso vizinho obrigado',
  de: 'der die das ein eine und ist ich nicht mit für mein meine wir sie von zu auf den dem hat aber haben kann mich danke',
  it: 'la lo il gli una che per con mio mia non è sono di del della ma ho mi hanno questo voglio posso perché vicino grazie',
  vi: 'tôi của và là không có cho với này được một người trong nhà họ những cảm ơn',
  tl: 'ang ng mga sa ko ako hindi na ay po namin kami siya nila kung salamat',
  en: 'the a an is are was were be been and or to of my your our we they you he she it this that not for with from have has had do does can will would what how who when there their them if but about on at by please i me',
};
const LISTS = Object.entries(SMALL).map(([lang, words]) => [lang, new Set(words.split(' '))]);

const bare = (t) => String(t ?? '').replace(/https?:\/\/\S+|[\w.+%-]+@[\w-]+(?:\.[\w-]+)+/g, ' ');
/** 只有它才用的字母。 */
const OWN = { es: /[ñ¿¡]/i, pt: /[ãõ]/i, de: /[äöüß]/i, fr: /[œêèùî]|\b[ldjnmcs]['’](?=[a-zéêh])/i, it: /[ìò]/i, vi: /[ơưđăạảếềệốồộ]/i };
const latin = (t) => t.match(/[A-Za-z\u00c0-\u024f\u1e00-\u1eff]+(?:['’][A-Za-z]+)*/g) ?? [];
const count = (t, re) => (t.match(re) ?? []).length;

/** 这段话是哪种语言。什么都认不出（只有数字、邮箱）返回空。 */
export function spokenIn(text) {
  const t = bare(text), han = count(t, HAN), kana = count(t, /[\u3041-\u3096\u30a1-\u30fa]/g), words = latin(t);
  const chinese = (s) => { const n = count(s, HAN); return n >= 4 && n > latin(s).length; };
  // 日文的助词、词尾都是假名，占不到一成的只是中文里夹了个日本词。
  if (kana > 1 && kana * 9 >= han && kana > words.length) return 'ja';
  // 一整行都是中文的也算：他用中文问一句，下面贴一大段英文通知。
  if (han && !kana && (han >= words.length * 2 || t.split('\n').some(chinese))) return 'zh';
  if (han && kana && han > words.length) return 'zh';
  const letters = words.join('').length;
  const script = SCRIPTS.map(([lang, re]) => [lang, count(t, re)]).sort((a, b) => b[1] - a[1])[0];
  if (script[1] > 1 && script[1] > letters / 2) return script[0];
  if (!words.length) return '';
  const low = words.map((w) => w.toLowerCase());
  const [best, english] = [LISTS.filter(([l]) => l !== 'en').map(([l, s]) => { const n = low.filter((w) => s.has(w)).length; return [l, n && OWN[l]?.test(t) ? n + 2 : n]; }).sort((a, b) => b[1] - a[1])[0], low.filter((w) => LISTS.at(-1)[1].has(w)).length];
  return best[1] >= 2 && best[1] > english ? best[0] : 'en';
}

/** 真的在写中文。 */
export const isChinese = (text) => spokenIn(text) === 'zh';

/** 一句、一行是不是中文句子：里头多是英文案名、条号的也算（“见 Foley v. Harris（1982）”）；英文句子里夹个中文名字的不算。 */
export const chineseLine = (line) => { const t = bare(line); return isChinese(t) || (count(t, HAN) > 0 && !count(t, /[\u3041-\u3096\u30a1-\u30fa]/g) && !latin(t).some((w) => LISTS.at(-1)[1].has(w.toLowerCase()))); };

/** 整段对话说的是哪种话。list：他自己说的每一条，从早到晚。
 *  “ok”“thanks”这种短英文说明不了什么；一样多时不算英文的那种（说中文的人会贴英文通知，反过来的没有）。 */
export function talkIn(list) {
  const seen = new Map();
  let weak = '';
  for (const text of list) {
    const lang = spokenIn(text);
    if (!lang) continue;
    if (LISTS.some(([l]) => l === lang) && latin(bare(text)).length < (lang === 'en' ? 6 : 4)) { weak ||= lang; continue; }
    seen.set(lang, (seen.get(lang) ?? 0) + 1);
  }
  const most = Math.max(0, ...seen.values()), top = [...seen].filter(([, n]) => n === most).map(([l]) => l);
  return top.filter((l) => l !== 'en').at(-1) ?? top[0] ?? (weak || 'en');
}
