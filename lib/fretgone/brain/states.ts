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
  /\b[A-Z][a-z]+,\s*([A-Z]{2})\b(?!['’&-])/g,
];
// “in OR out”“in LA”（洛杉矶）“in ID”这类本身是词或别的意思：只在方括号里才算州。
const WORDS = new Set(["IN", "OR", "OK", "HI", "ME", "LA", "ID"]);

/** 一段话里提到的州（小写）。 */
export const stateNamed = (text: string) => [
  ...new Set([
    ...[...text.matchAll(STATE_NAMES)].map((m) => m[1].toLowerCase()),
    ...SHORT.flatMap((re, n) => [...text.matchAll(re)].filter((m) => CODES[m[1]] && (n === 0 || !WORDS.has(m[1]))).map((m) => CODES[m[1]].toLowerCase())),
  ]),
];
