// 信是寄给董事会的。他问我们的话（“我该不该报警”“在俄亥俄我有什么法律办法”）原样进信，等于向对方要自己的打法，还会交底
// （2026-12-24 生帖：1c9zhq8、1hl6r7o、1c7lyr8）。问对方的问题（“这条规定管不管复合材料露台”）照留。
const TO_US = /\bshould I\b|\bdo I have\b(?! to\b)|\bam I (?:wrong|in the wrong|crazy|overreacting)\b|\bwhat (?:can|should|could) I do\b|\bwhat (?:\w+ ){0,3}(?:steps|options|rights|recourse|legal arguments?) (?:\w+ ){0,3}(?:do|can) I\b|\bwhat (?:\w+ ){0,3}(?:legal arguments?|recourse)\b|\bhow (?:do|can|should|would) I (?:\w+ly )?(?:handle|deal|fight|prove|get out|stop|sue|go about)\b|\bhow can I (?:lawfully|legally)\b|\bcan I (?:sue|fight|report them|take them|do (?:anything|something))\b|\bbest way to\b|\bis it (?:worth|just me)\b|\b(?:call|calling) (?:the )?(?:police|cops)\b|\b(?:any|your) (?:advice|thoughts)\b|\bwhat would you\b|\b(?:has )?any(?:one|body) (?:else|here|dealt|been)\b|\bare you (?:asking|looking)\b|\b(?:my|our) (?:(?!board member)[\w-]+ ){0,4}hoa\b|\bmy (?:[\w-]+ ){0,4}board\b(?! member)/i;

/** 一段话里拿掉问我们的那几句。onlyAsked：只动以问号结尾的句子（讲经过的栏位），问题栏连没打问号的也看。 */
export function forBoard(text, { onlyAsked = false } = {}) {
  const parts = String(text ?? '').split(/\n+|(?<=[.!?]["”']?)\s+(?=[A-Z"“\d-])/).map((x) => x.trim()).filter(Boolean);
  const kept = parts.filter((x) => (onlyAsked && !/\?["”']?$/.test(x)) || !TO_US.test(x));
  return kept.length === parts.length ? String(text ?? '') : kept.join('\n');
}
