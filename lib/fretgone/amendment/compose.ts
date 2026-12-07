// 修改章程：邮件文案（纯函数）。gmail-send 只支持纯文本，所以「按钮」是一条链接。
// 没有网页表态：法律上有效的只有书面签名请愿、正式选票 / 会议表决、签署登记，邮件只引导这些步骤。
import { type AmendmentLaw, lawFor, lawSummary, thresholds, type Thresholds } from "./law";

export type CampaignView = {
  community: string;
  state: string;
  title: string;
  proposal: string;
  totalUnits: number | null;
  ownerName: string;
};

const pct = (law: AmendmentLaw, which: "pass" | "special") => {
  const fr = which === "pass" ? law.passFraction : law.specialMeetingFraction;
  if (!fr) return null;
  return fr.num === 2 && fr.den === 3 ? "two-thirds" : fr.num * 2 === fr.den ? "more than half" : `${Math.round((fr.num / fr.den) * 100)} percent`;
};

/** 本州修改章程的正式步骤：启动表决 → 本州表决方式 → 通过门槛 → 签署登记。 */
export function formalSteps(law: AmendmentLaw, t: Thresholds | null): string[] {
  const of = (n: number | null | undefined) => (n != null && t ? ` (${n} of ${t.total} homes)` : "");
  const special = pct(law, "special");
  const pass = pct(law, "pass");
  const start = special && law.specialCite
    ? `Start the vote. The Board can put the amendment to the owners. If it does not, owners holding ${special} of the votes${of(t?.specialMeeting)} can require a special meeting by signing a written request to the Board (${law.specialCite}).`
    : "Start the vote. The Board can put the amendment to the owners. If it does not, owners can require a special meeting by a signed written request as your bylaws provide.";
  const threshold = pass && law.passCite
    ? `To pass, ${pass} of all voting interests${of(t?.pass)} must vote yes, not just of those who vote, unless your declaration sets a different number (${law.passCite}).`
    : law.passCite
      ? `To pass, the amendment needs the percentage set in your declaration (${law.passCite}).`
      : "To pass, the amendment needs the percentage set in your declaration.";
  const how = law.procedure.length
    ? law.procedure
    : [
        "Notice, the meeting or ballot, and proxies follow your declaration and bylaws. Every owner must get the full text of the amendment before voting.",
        "After it passes, an officer signs the amendment and it is recorded in the county public records. It usually takes effect only when recorded.",
      ];
  const [voting, ...rest] = how;
  return [start, voting, threshold, ...rest];
}

const numbered = (steps: string[]) => steps.map((s, i) => `${i + 1}. ${s}`);

export function boardEmail(c: CampaignView, petitionLink: string): { subject: string; text: string } {
  const law = lawFor(c.state);
  const lines = [
    `Dear Board of ${c.community},`,
    "",
    `${c.ownerName}, an owner, asks the Board to put the following amendment to a vote of the owners.`,
    "",
    `Proposal: ${c.title}`,
    "",
    "Full text:",
    c.proposal,
    "",
    `How an amendment is adopted in ${law.name} (summary, not legal advice):`,
    ...numbered(formalSteps(law, thresholds(law, c.totalUnits))),
    ...(law.reviewed ? [] : ["", ...lawSummary(law)]),
    "",
    "The owner asks the Board to:",
    "1. Reply to all and say whether the Board will put the amendment to a vote, and when.",
    "2. Forward the separate email titled \"Notice to owners\" to all owners, so owners who support the change can sign the petition.",
    "",
    `Signed petitions go to the Board. The printable petition is here: ${petitionLink}`,
    "",
    "Sent by FretGone at the owner's request. The owner is copied.",
  ];
  return { subject: `Request to put an amendment to an owner vote (${c.community})`, text: lines.join("\n") };
}

export function ownerVerifyEmail(community: string, link: string): { subject: string; text: string } {
  return {
    subject: `Confirm your request to amend the rules of ${community}`,
    text: [
      "You asked FretGone to email your Board about amending your community's governing documents.",
      "",
      "Nothing has been sent to the Board yet. Confirm that this request is yours and we will send it, with you copied:",
      link,
      "",
      "If you did not make this request, ignore this email and nothing will be sent.",
    ].join("\n"),
  };
}

/** 给业主的通知：董事会原样转发。只写提案、全文和签名请愿书，不带发起人邮箱。 */
export function invitationEmail(c: CampaignView, petitionLink: string): { subject: string; text: string } {
  return {
    subject: `Notice to owners: proposed amendment (${c.community})`,
    text: [
      `An owner proposes this amendment to the governing documents of ${c.community}:`,
      "",
      c.title,
      "",
      c.proposal,
      "",
      "If you support putting it to a vote, print and sign the petition and return it to the Board:",
      petitionLink,
      "",
      "Signing is not a vote. Every owner will receive formal notice and can vote before anything changes.",
    ].join("\n"),
  };
}

/** 请愿书正文（网页打印用）。 */
export function petitionText(c: CampaignView): string {
  const law = lawFor(c.state);
  const basis = law.specialCite && law.specialMeetingFraction ? `${law.specialCite} and our governing documents` : "our governing documents";
  return `To the Board of ${c.community}: We, the undersigned owners, request a special meeting of the members under ${basis}, to consider and vote on the amendment below, and ask that every owner receive notice and the full text of the amendment as the law and our governing documents require.`;
}
