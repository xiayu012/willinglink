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
