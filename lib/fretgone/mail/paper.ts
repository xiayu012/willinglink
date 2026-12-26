// 自写信打印出来寄挂号（2026-12-24 电脑串派活）：纸质信要有日期、寄件人、收件地址、签名行。
// 信里已经写了的不重复加，没有的留空行给他手写。
const ZIP = /\b[A-Z]{2}\.? +\d{5}(-\d{4})?\b/;
const DATE = /\b(January|February|March|April|May|June|July|August|September|October|November|December) +\d{1,2},? +\d{4}\b|\b\d{1,2}\/\d{1,2}\/\d{2,4}\b|\[date\]/i;
const SIGN_OFF = /^[ \t]*(sincerely( yours)?|(best|kind|warm) regards|regards|best|respectfully( submitted)?|cordially|thank you|thanks)[,.]?[ \t]*$/i;
const GREETING = /^[ \t]*(dear\b|hello\b|hi [^\n]{0,40},|to (the|my) )/i;
const BLANK = "_________________________________";

export function paperLetter(letter: string, today: Date = new Date()) {
  const lines = letter.trim().split("\n");
  const greeting = lines.findIndex((l) => GREETING.test(l));
  const head = lines.slice(0, greeting < 0 ? 6 : greeting);
  const addresses = head.filter((l) => ZIP.test(l)).length;
  const top: string[] = [];
  if (!head.some((l) => DATE.test(l))) top.push(today.toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" }));
  // 信头已经写了 “From:” “To:” 行的，空行接在那一行下面，不另起一套（2026-12-26 线上看到两套抬头）。
  for (const [label, row, need] of [["From:", /^[ \t*]*from\b[ \t*]*:/i, 1], ["Mail to:", /^[ \t*]*to\b[ \t*]*:/i, 2]] as const) {
    if (addresses >= need) continue;
    const at = lines.findIndex((l, i) => (greeting < 0 || i < greeting) && row.test(l));
    if (at < 0) top.push(`${label}\n${BLANK}\n${BLANK}`);
    else lines.splice(at + 1, 0, BLANK, BLANK);
  }
  if (!letter.includes("___")) {
    const off = lines.findLastIndex((l) => SIGN_OFF.test(l));
    if (off >= 0) lines.splice(off + 1, 0, "", "", BLANK);
    else lines.push("", "", `Signature: ${BLANK}`);
  }
  return [...top, lines.join("\n")].join("\n\n");
}
