// 修改章程：邮件文案（纯函数）。gmail-send 只支持纯文本，所以「按钮」是一条链接。
import { lawFor, lawSummary, thresholds } from "./law";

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
    "Why we ask the Board to forward it: owners usually cannot get each other's email addresses, so the Board is the only party that can reach everyone.",
    "",
    "What the owner is asking for:",
    "1. Forward the invitation below to all owners (and post it where meeting notices are posted, if you prefer).",
    "2. Tell the owner, by replying to this email, whether the Board will do so and by when.",
    "",
    `Rules that apply in ${law.name} (summarized, not legal advice):`,
    ...lawSummary(law).map((n) => `- ${n}`),
    ...(t?.specialMeeting != null || t?.pass != null
      ? [`- With ${t.total} voting interests: ${[t.specialMeeting != null ? `${t.specialMeeting} can call a special meeting` : "", t.pass != null ? `${t.pass} affirmative votes pass an amendment` : ""].filter(Boolean).join(", and ")}, unless your documents say otherwise.`]
      : []),
    "- Answers on our page show support only. They are not votes.",
    "",
    "We are sending a separate email titled \"Invitation for owners\" that contains only the invitation, so the Board can forward it to owners as is. Owners can also answer here:",
    link,
    "",
    "This message was sent by FretGone on the owner's request, and the owner is copied. Please reply to all.",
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

/** 只含邀请的邮件：董事会原样转发即可，不带董事会信件内容，也不抄送发起人邮箱。 */
export function invitationEmail(c: CampaignView, link: string): { subject: string; text: string } {
  return { subject: `Invitation for owners: proposed amendment in ${c.community}`, text: inviteText(c, link) };
}

export function milestoneEmail(
  kind: "special" | "pass",
  c: CampaignView & { boardEmail: string },
  units: string[],
  t: { total: number; specialMeeting: number | null; pass: number | null }
): { subject: string; text: string } {
  const list = units.map((u) => `- ${u}`).join("\n");
  const law = lawFor(c.state);
  if (kind === "special") {
    return {
      subject: `${units.length} units support your amendment in ${c.community}: you can ask for a special meeting`,
      text: [
        `Good news: ${units.length} of ${t.total} units have said they support "${c.title}". That reaches the ${t.specialMeeting} units that ${law.specialCite} requires to call a special meeting of members in ${law.name}, unless your governing documents set a lower percentage.`,
        "",
        "A click on our page is not a signature or a vote. To call the meeting, the supporting owners need to sign a written request. A draft you can circulate to them:",
        "",
        `To the Board of ${c.community}:`,
        `The undersigned owners call a special meeting of the members under ${law.specialCite} and our governing documents to consider and vote on the following amendment:`,
        c.proposal,
        "Owner name / Unit / Signature / Date",
        "",
        "Units that said they support it so far:",
        list,
        "",
        `When the request is signed, send it to the Board (${c.boardEmail}) and keep a copy.${law.noticeDays ? ` The meeting needs at least ${law.noticeDays[0]} days' notice.` : ""}`,
        "",
        "This is general information, not legal advice. Check your declaration and bylaws for different thresholds.",
      ].join("\n"),
    };
  }
  return {
    subject: `${units.length} units support your amendment in ${c.community}: enough to pass if they vote`,
    text: [
      `${units.length} of ${t.total} units have said they support "${c.title}". That reaches the ${t.pass} units that ${law.passCite} requires to adopt an amendment in ${law.name}, unless your governing documents say otherwise.`,
      "",
      "Support on our page is not a vote. Next steps:",
      "1. Ask the Board to put the amendment, with its full text, to a vote at a properly noticed members' meeting or by the ballot method your documents allow.",
      "2. Make sure the supporting owners actually vote or give a proxy.",
      "3. After it passes, record the amendment in the county public records as your documents and state law require.",
      "",
      "Units that said they support it:",
      list,
      "",
      "This is general information, not legal advice.",
    ].join("\n"),
  };
}
