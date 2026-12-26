// 从他自己打的话里认他本人的姓名、门牌、单元号，和他说的物业办公室电话。公用：要少让人填空的地方都引这里。
// 只认说得明白的写法，认不准就空着（宁可留空，不把邻居的单元、本人的手机号写进信）。后说的盖过先说的。
// 传进来的只能是他本人的话（brain.ts theirWords / own-words.ts personSaid），不含系统通知和别人的回信。
// 起因（2026-12-26 线上实测）：他说过电话、姓名、单元号，代码起的催办信却是空壳，没有办公电话就打不成。
const PHONE = /(?<![\d$])(?:\+?1[ .-]?)?(?:\(\d{3}\)|\d{3})[ .-]?\d{3}[ .-]?\d{4}(?!\d)/g;
const OFFICE = /\b(office|manager|management|property|company|their)\b|物业|经理|办公|他们/i;
const OWN = /\b(my (?:own )?(?:phone|number|cell|mobile)|(?:call|reach|text) me)\b|我的(?:电话|手机|号码)/i;

const STREET = String.raw`(\d{1,6}[A-Za-z]?\s+(?:[NSEW]\.?\s+)?(?:[A-Z0-9][\w'’-]*\s+){0,3}?(?:Street|St|Avenue|Ave|Road|Rd|Drive|Dr|Lane|Ln|Court|Ct|Circle|Cir|Way|Boulevard|Blvd|Place|Pl|Terrace|Ter|Trail|Parkway|Pkwy)\b)`;
const ADDRESS = [
  new RegExp(String.raw`\b(?:I(?:['’]m| am)?\s+(?:(?:own|live|rent)\s+(?:(?:a|the)\s+(?:home|house|condo|townhome)\s+)?(?:at\s+|in\s+)?|at\s+)|[Mm]y\s+(?:(?:home|house)(?:\s+is)?\s+at|address\s+is)\s+)${STREET}`, "g"),
  new RegExp(String.raw`\b(?:I(?:['’]m| am)|[Mm]y name is)\s+[A-Z][\p{L}'’ -]{1,40}?\s+at\s+${STREET}`, "gu"),
];
const NAME = [
  /\b(?:[Mm]y name is|[Mm]y name['’]s)\s+([A-Z][\p{L}'’-]+(?:[ \t]+(?!(?:at|and|in)\b)[A-Z][\p{L}'’-]+){0,2})/gu,
  /\bI(?:['’]m| am)\s+([A-Z][\p{Ll}'’-]+[ \t]+[A-Z][\p{Ll}'’-]+)(?=\s+at\s+\d)/gu,
  /我叫\s*([\u4e00-\u9fff]{2,4}|[A-Z][A-Za-z'’-]+(?: [A-Z][A-Za-z'’-]+){0,2})/g,
];
const UNIT = [
  /\b(?:I(?:['’]m| am)?(?: (?:own|live in|rent|in))?|my)\s+(unit|apt\.?|apartment|lot)\s*#?\s*(\d+[A-Za-z]?|[A-Z]-?\d+)\b/gi,
  /\bmy name is [^.!?\n]{1,40}?,\s*(unit|apt\.?|apartment|lot)\s*#?\s*(\d+[A-Za-z]?|[A-Z]-?\d+)\b/gi,
];

const last = (said: string, res: RegExp[]) => res.flatMap((r) => [...said.matchAll(r)]).sort((a, b) => a.index - b.index).at(-1);

export type SelfFacts = { officePhone?: string; name?: string; /** 门牌和单元号，有哪样放哪样。 */ home?: string };

export function selfFacts(said: string): SelfFacts {
  const officePhone = said.split(/(?<=[.!?。！？])\s+|[\n。！？]/).filter((s) => OFFICE.test(s) && !OWN.test(s)).flatMap((s) => s.match(PHONE) ?? []).at(-1)?.trim();
  const name = last(said, NAME)?.[1]?.trim();
  const unit = last(said, UNIT);
  const label = unit && `${unit[1].toLowerCase().startsWith("lot") ? "Lot" : "Unit"} ${unit[2]}`;
  const home = [last(said, ADDRESS)?.[1]?.replace(/\s+/g, " "), label].filter(Boolean).join(", ");
  return { ...(officePhone ? { officePhone } : {}), ...(name ? { name } : {}), ...(home ? { home } : {}) };
}
