// 修改章程：邮件文案（纯函数）。gmail-send 只支持纯文本，所以「按钮」是一条链接。
import { lawFor, thresholds } from "./law";

export type CampaignView = {
  community: string;
  state: string;
  title: string;
  proposal: string;
  totalUnits: number | null;
  ownerName: string;
};

export function inviteText(c: CampaignView, link: string): string {
  return [
    `A neighbor in ${c.community} proposes to amend the community's governing documents.`,
    "",
    `Proposal: ${c.title}`,
    "",
    "Proposed text:",
    c.proposal,
    "",
    "Tell us where you stand. It takes one click and you do not need an account:",
    link,
    "",
    "Your answer shows support only. It is not a vote. Any amendment still needs a properly noticed meeting or ballot under your governing documents.",
  ].join("\n");
}

export function boardEmail(c: CampaignView, link: string): { subject: string; text: string } {
  const law = lawFor(c.state);
  const t = thresholds(law, c.totalUnits);
  const lines = [
    `Dear Board of ${c.community},`,
    "",
    `${c.ownerName} is an owner in your community and asks the Board to forward the invitation below to all owners.`,
    "",
    "Why we ask the Board to forward it: owners cannot obtain each other's email addresses from the official records, so the Board is the only party that can reach everyone.",
    "",
    "What the owner is asking for:",
    "1. Forward the invitation below to all owners (and post it where meeting notices are posted, if you prefer).",
    "2. Tell the owner, by replying to this email, whether the Board will do so and by when.",
    "",
    ...(law.supported
      ? [
          "Relevant rules (Florida, summarized, not legal advice):",
          ...law.notes.map((n) => `- ${n}`),
          ...(t?.specialMeeting != null && t.pass != null
            ? [`- With ${t.total} voting interests: ${t.specialMeeting} can call a special meeting, and ${t.pass} affirmative votes pass an amendment, unless your documents say otherwise.`]
            : []),
          "",
        ]
      : [...law.notes, ""]),
    "---- Invitation to forward ----",
    "",
    inviteText(c, link),
    "",
    "---- End of invitation ----",
    "",
    "This message was sent by WillingLink on the owner's request, and the owner is copied. Please reply to all.",
  ];
  return { subject: `Owner request: please forward an invitation to amend the governing documents (${c.community})`, text: lines.join("\n") };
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
