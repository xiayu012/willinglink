// 紧急维修给董事会的那一封（2026-12-27 小版本）：页面和网站 AI 的那只手用同一份字，只填本人自己说过的话。
// 两种发法不一样。页面是他从自己邮箱发、抄送我们：收信程序据此立方案，信里带董事填表的链接。
// 由我们代寄时收信程序不处理自己发出去的信（不立方案，链接是死的），所以不带链接，只请董事会回信；回信转给他本人。
export type RepairFacts = { community?: string; company?: string; cap?: string; name?: string };

export function boardLetter({ community, company, cap, name }: RepairFacts, reference = ""): string {
  const limit = Number(String(cap ?? "").replace(/[^\d]/g, ""));
  return [
    "Dear Board,",
    "",
    // 2026-12-12 jimmy 亲自口述的内容：推荐一个工具；董事不用待命；工具属于董事会，所以是 HOA 在叫人修公共区域。
    `I'd like to recommend a tool for emergency repairs${community ? ` at ${community}` : ""}. When something breaks, a homeowner reports it and the tool dispatches ${company || "our repair company"} right away. No director has to be on call.`,
    ...(limit ? ["", `I suggest a limit of $${limit.toLocaleString("en-US")} per repair without a separate vote.`] : []),
    "",
    `It also keeps things clear. The tool belongs to the board, so when it sends for a repair, it's the HOA asking, for our common areas. Homeowners only need to call the tool to report it, and it notifies ${company || "our repair company"} automatically.`,
    "",
    // 2026-12-12 jimmy：业主不接收修理公司信息、也不指挥董事回复全部；董事收到我们的短链接后在表单里填。
    ...(reference ? ["Approve it and add our repair companies here:", `https://fretgone.com/board/plan/${reference}`] : ["If the board is in favor, please reply to this email."]),
    "",
    "Thank you,",
    ...(name ? [name] : []),
  ].join("\n");
}

export const boardSubject = (community?: string) => `Emergency repair plan — ${community || "our association"}`;

/** 去掉开头的 The / Our 之类；只剩行业名或后缀的不算一个名字。 */
const named = (m: string | undefined) => {
  const words = (m ?? "").trim().split(/\s+/);
  while (words.length && /^(the|our|my|a|an|in|at|and|but|so|we|i|call|called|from|with|is)$/i.test(words[0])) words.shift();
  return words.length > 1 ? words.join(" ") : undefined;
};
const COMPANY = /\b((?:[A-Z][\w'’&.-]*[ \t]+){1,4}(?:Plumbing|Plumbers|Electric|Electrical|Heating|HVAC|Roofing|Restoration|Locksmiths?|Handyman|Mechanical)(?:[ \t]+(?:Company|Co\.|Inc\.?|LLC|Services?))?)(?![ \t]+(?:bill|system|panel|unit|line|code))/;
const COMMUNITY = /\b((?:[A-Z][\w'’&-]*[ \t]+){1,4}(?:Condominiums?|Condos|Condo(?:minium)? Association|Homeowners'? Association|Owners'? Association|HOA|Villas|Townhomes|Towers|Estates))\b/;
const CAP = [
  /(?:\bcap\b|\blimit\b|\bup to\b|\b(?:no|not) more than\b|\bmax(?:imum)?\b|上限|不超过|最多)[^$\d\n.]{0,24}\$[ \t]?([\d,]{3,9})/i,
  /\$[ \t]?([\d,]{3,9})[ \t]*(?:(?:per|a|an|each)[ \t]+(?:repair|incident|call|emergency)|(?:repair |spending )?(?:cap|limit)\b)/i,
];

/** 从他说过的话里认小区名、修理公司、单次上限。认不准就空着（宁漏不错）。 */
export function repairFacts(said: string): RepairFacts {
  const community = named(COMMUNITY.exec(said)?.[1]), company = named(COMPANY.exec(said)?.[1]);
  const cap = CAP.map((p) => p.exec(said)?.[1]).find(Boolean)?.replace(/,/g, "");
  return { ...(community ? { community } : {}), ...(company ? { company } : {}), ...(cap ? { cap } : {}) };
}
