// 信里替他说的打算和威胁（2026-12-26 读存下的回话）：判断模型把“我会……”当承诺放过，
// 可报警、起诉、投诉是他没说过要做的事，寄出去就算他说的。认得出的几类用代码列进核对清单。

const INTENT = /\b(?:I|we)(?: will|['’]ll| intend to| plan to| am going to| are going to| am prepared to| reserve the right to)\b|我们?(?:会|将|打算|准备)/i;

/** [信里提到的, 他自己说过才不算替他说的]。 */
const KINDS: [RegExp, RegExp][] = [
  [/\b(?:police|sheriff|law enforcement)\b|报警|警方/i, /\b(?:police|sheriff|cops?|officer|law enforcement)\b|报警|警/i],
  [/\b(?:small claims|sue|lawsuit|court|legal action|attorney|lawyer)\b|起诉|小额法庭|法院|律师/i, /\b(?:small claims|su(?:e|ed|ing)|lawsuit|court|attorney|lawyer|legal)\b|起诉|法庭|法院|律师|告他|告他们/i],
  [/\bcomplain(?:t)?\b|\battorney general\b|\b(?:health|code|building|inspection) (?:department|office|enforcement)\b|\binspector\b|\breport\b[^.!?]{0,60}\b(?:to|with)\b(?![^.!?]{0,25}\b(?:board|manager|management|you)\b)|投诉|举报/i, /\bcomplain|\breport|\battorney general\b|\binspector\b|\bdepartment\b|投诉|举报/i],
];

/** 这一句是他没说过的打算或威胁。 */
export const unsaidPromise = (sentence: string, said: string): boolean => INTENT.test(sentence) && KINDS.some(([theirs, his]) => theirs.test(sentence) && !his.test(said));

const DUES = "(?:dues|assessments?|(?:HOA|association|condo|monthly|maintenance) fees?)";
const STOP = new RegExp(`\\b(?:I|we)(?: will|['’]ll| am|['’]m| are|['’]re| intend to| plan to| may| have to| must| shall)\\b(?![^.!?]{0,30}\\bnot stop\\b)[^.!?]{0,60}?\\b(?:stop(?:ping)? (?:paying|payment)|with(?:hold|holding)|not (?:be )?pay(?:ing)?|suspend(?:ing)? (?:paying|payment))\\b[^.!?]{0,40}?\\b${DUES}\\b|我们?[^。！？]{0,8}(?:停付|停交|停缴|暂停(?:支付|缴纳|交)|拒(?:付|交|缴)|不再?(?:交|缴|付))[^。！？]{0,10}(?:会费|物业费|管理费)`, "i");

/** 这一句是他没说过的“停付会费”：信里直接不要。 */
export const unsaidDuesStop = (sentence: string, said: string): boolean =>
  STOP.test(sentence) && !/\b(?:stop(?:ped)? paying|withh(?:o|e)ld|not (?:going to )?pay|won['’]t pay|refus\w* to pay)\b|停付|停交|不交|不缴|拒交/i.test(said);

// “I have dated photographs” 是在说他手里有什么（2026-12-27 线上：这句没人说过，跟着一个 YES 寄了出去）。
// 判断模型把后半句“will send them on request”当成打算放过了，所以手里有证据这一类由代码认出来，单独问一句。
const PROOF: [string, RegExp][] = [
  ["photo(?:graph)?s?|pictures?|照片|相片|图片", /photo|picture|\bpics?\b|\bimages?\b|照片|相片|图片|拍/i],
  ["videos?|footage|录像|视频|监控", /video|footage|camera|录像|视频|监控/i],
  ["(?:audio |voice )?recordings?|录音", /\brecorded\b|recording|录音/i],
  ["receipts?|invoices?|收据|发票", /receipt|invoice|收据|发票|票据/i],
  ["screenshots?|截图", /screen ?shot|截图/i],
  ["witness(?:es)?|证人", /witness|\bsaw\b|证人|看到|看见/i],
];
const FILLER = "(?:(?:a|an|the|my|our|some|several|many|two|three|four|\\d+|dated|date-stamped|time-?stamped|timestamped|written|recent|clear|all|these|those|supporting|cop(?:y|ies) of|got|taken|kept|saved) ){0,5}";
/** 删掉了那一句，紧跟着指着它说的下一句（“They show…”）也不能留，不然读不通。 */
export const pointsBack = (sentence: string): boolean =>
  /^\W*(?:(?:they|these|those)\b|the (?:photo(?:graph)?s|pictures|videos?|recordings?|receipts|screenshots)\b)|^\s*(?:这些|它们|这张|这段)/i.test(sentence);

/** 他（信里的“我”）手里有、能交出来、随信附上的那几样东西里，他自己的话里找不到字的。只是疑点：删不删由判断模型看意思定（letter-judge.ts）。 */
export function unsaidEvidence(sentence: string, own: string): string[] {
  // “以后边做边发给你照片”是打算，不是说手里已经有。
  const claim = sentence.replace(/\b(?:I|we) will (?:send|provide|share)\b[^.;]*?\b(?:as|once|when|after)\b[^.;]*/gi, "");
  return PROOF.flatMap(([noun, told]) => {
    if (told.test(own)) return [];
    const has = `\\b(?:I|we)(?:['’]ve| have| has| still have| kept| keep| hold| saved| took| can (?:send|provide|share|show)| will (?:send|provide|share|attach)| am (?:attaching|enclosing)| attach(?:ed)?| enclose(?:d)?)(?: you)? ${FILLER}(${noun})`;
    const attached = `(${noun})[^.;]{0,30}\\b(?:are|is) (?:attached|enclosed)|\\b(?:attached|enclosed) (?:are|is) ${FILLER}(${noun})`;
    const hit = new RegExp(`${has}|${attached}|我(?:们)?(?:手[里上]|这边)?(?:有|保留了|拍了|留着|存了|可以提供|随信附)[^。，；]{0,10}(${noun})`, "i").exec(claim)?.slice(1).find(Boolean);
    return hit ? [hit] : [];
  });
}
