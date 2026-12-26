// 催办信（owner-request）两个工作日没回要代打物业办公室，信里没有办公电话就打不成。
// 2026-12-26 线上实测：他在对话里说过电话、姓名、单元号，代码起的信却是空壳。这里从他自己的话里认，认不准就空着。后说的盖过先说的。
const PHONE = /(?<![\d$])(?:\+?1[ .-]?)?(?:\(\d{3}\)|\d{3})[ .-]?\d{3}[ .-]?\d{4}(?!\d)/g;
const OFFICE = /\b(office|manager|management|property|company|their)\b|物业|经理|办公|他们/i;
const OWN = /\b(my (?:own )?(?:phone|number|cell|mobile)|(?:call|reach|text) me)\b|我的(?:电话|手机|号码)/i;
const NAME = [/\b(?:[Mm]y name is|[Mm]y name['’]s)\s+([A-Z][\p{L}'’-]+(?:[ \t]+[A-Z][\p{L}'’-]+){0,2})/gu, /我叫\s*([\u4e00-\u9fff]{2,4}|[A-Z][A-Za-z'’-]+(?: [A-Z][A-Za-z'’-]+){0,2})/g];
const UNIT = [/\b(?:I(?:['’]m| am)?(?: (?:own|live in|rent|in))?|my)\s+(unit|apt\.?|apartment|lot)\s*#?\s*(\d+[A-Za-z]?|[A-Z]-?\d+)\b/gi, /\bmy name is [^.!?\n]{1,40}?,\s*(unit|apt\.?|apartment|lot)\s*#?\s*(\d+[A-Za-z]?|[A-Z]-?\d+)\b/gi];

const last = (said: string, res: RegExp[]) => res.flatMap((r) => [...said.matchAll(r)]).sort((a, b) => a.index - b.index).at(-1);

export function callerFacts(said: string): { phone?: string; name?: string; home?: string } {
  const phone = said.split(/(?<=[.!?。！？])\s+|[\n。！？]/).filter((s) => OFFICE.test(s) && !OWN.test(s)).flatMap((s) => s.match(PHONE) ?? []).at(-1)?.trim();
  const name = last(said, NAME)?.[1]?.trim();
  const unit = last(said, UNIT);
  const kind = unit?.[1].toLowerCase().startsWith("lot") ? "Lot" : "Unit";
  return { ...(phone ? { phone } : {}), ...(name ? { name } : {}), ...(unit ? { home: `${kind} ${unit[2]}` } : {}) };
}
