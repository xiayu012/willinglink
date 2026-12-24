import { authorityHolderLetter, authorityRequestLetter, neighborsLetter, ruleAtHome } from "@/workers/gmail/authority-request.mjs";
import { checks, SIGN, texts, type Answers, type FeatureManifest } from "../types";

// 这个 HOA 凭什么管我、我必须加入付费吗（2026-12-17，覆盖地图缺口约 270 帖）。没有后台流程，不引法条：只要求书面出示权力来源，并请求出示前不记录留置权。业主从自己的邮箱发出。
// 2026-12-23（r/HOA 1gprgh9，弗州）：从没成立过协会，开发商还握着登记的限制、打算转给一群邻居。加 informal、developerHolds、plan，
// 并给开发商一封第二封信：要动工的人先请真正有权的人书面答复。开发商是小区外的人，那封不抄送我们。
// 协会的权力转没转手，这封信只问；其他业主有时也能自己依登记的限制起诉，步骤里照实说。
const facts = (a: Answers) => {
  const f = { ...a, ...checks(a, "noDeed", "newlyFormed", "leave", "informal", "developerHolds", "unregistered", "noDues", "paid", "selfAppointed"), ...texts(a, "holder", "plan", "rule", "since", "forWhat") };
  return Object.assign(f, { rule: ruleAtHome(f.rule as string | undefined) });
};

// 2026-12-23（r/fuckHOA wh8w0q）：几户邻居后来自己成立协会、没选举，又要钱又要罚。加 selfAppointed、rule、since、forWhat；违规通知在这一封里一起争，
// 不另写“请改规矩”的信（那等于先认了它管得着）；第二封给每一户。不引法条。
const newGroup = (a: Answers) => { const f = facts(a); return f.newlyFormed && f.selfAppointed && !f.developerHolds && !f.unregistered; };

export const authorityRequest: FeatureManifest = {
  id: "authority-request",
  title: "Is this HOA even valid? Do you have to pay?",
  what: "Never agreed to an HOA, it started after you bought, or you want to know whether your home can leave it: ask in writing for the recorded document that gives it power over your home and the provision for your assessment, for the provision on withdrawing a lot if you ask about leaving, and for it to hold off on liens and collections until it answers. If you cannot find the association in the state's records, a second letter asks the other owners what papers they have and what they want. If the original developer still holds the recorded restrictions, a second letter asks the developer to say so and to approve what you plan to build. If some owners set the association up later and nobody elected them, the letter also asks for the election, the cost of what they charge for and the rule behind any notice you got, and a second letter goes to every other owner.",
  example: "My deed and closing papers from when I bought on February 14, 2024 never mentioned any homeowners association, but the Willow Bend HOA started in September 2024 and is demanding $860 from me in Arkansas. I want the recorded document giving them power over my home and the provision for this assessment, and I want them to hold off on liens and collections until they answer. I'm Cole Patterson at 2271 Fox Run Road, Willow Bend HOA.",
  pickNote: "For one owner asking whether the HOA has power over their home, whether they must join or pay, or whether their own home can leave it. Also when a neighborhood group acts like an HOA but was never set up as one, or the original developer still holds the recorded restrictions and the owner wants to build something: it writes to the developer too, so do not ask the group for approval with change-request. When the group also sent a notice about something at the home, put it in rule here: a separate letter about the rule would accept that the group has the power. When there is no association or group at all, only an old recorded declaration: old-restrictions. When several owners want to dissolve or change the whole association together, use the owners-together tool.",
  audience: "owner",
  card: { group: "money", button: "Ask them to prove it", text: "Never agreed to an HOA, or the association started after you bought? Ask in writing for the recorded document that gives it power over your home, and for them to hold off on liens and collections until they show it." },
  steps: (a) => [
    { title: "Ask them to show their authority", text: "An association can only charge what a recorded document gives it the right to charge. The letter asks for that document, the one that puts your home inside the association, and the provision that sets your assessment." },
    { title: "Ask them to hold off", text: "The letter asks them not to record a lien or send your account to collection until they answer, and treats the amount as disputed." },
    ...(facts(a).developerHolds ? [{ title: "Ask the developer before you build", text: "If the developer still holds the rights, a signed answer from the developer is worth more than one from the group. Keep it with your deed. Other owners can sometimes enforce recorded restrictions themselves, so read what the declaration says about your project too." }] : []),
    ...(facts(a).unregistered && !facts(a).developerHolds ? [{ title: "Look in your closing papers", text: "The title insurance papers from your purchase list the recorded documents that bind your lot. If you cannot find them, ask the title company to send that list again." }, { title: "Ask the other owners", text: "Send them the second letter. When you know what everyone has and wants, Ask every owner what they prefer counts the answers, and all of you can decide whether to set it up properly, keep it voluntary or end it." }] : []),
    ...(newGroup(a) ? [
      { title: "Look up your own lot", text: "Ask the county recorder for every document recorded on your lot, and check your title insurance papers. A recorded document can bind a home even if the owner never signed it, so compare its date with the date you bought, and see whether it names an association at all." },
      { title: "Send the second letter to every home", text: "Owners who paid and owners who refused have the same question. When you know what everyone wants, Ask every owner what they prefer counts one answer per home.", href: "/owner-survey" },
      { title: "When they answer", text: "If the papers are real, ask for an election with all owners, then settle the notice with the board you elected. If there are none, ask for the notice to be withdrawn in writing. If a lien is recorded on your home, do not wait: take it to a local real estate lawyer." },
    ] : []),
    { title: "Check before you decide", text: "What they send tells you whether the association is real. This letter does not say you owe nothing or that you can stop paying." },
  ],
  recipient: "Board and manager emails",
  fields: [
    { key: "noDeed", kind: "check", label: "My deed and closing papers never mentioned the association.", about: "true if the person says their deed or closing papers never mentioned the association" },
    { key: "newlyFormed", kind: "check", label: "The association started after I bought my home.", about: "true if the association started after the person bought" },
    { key: "selfAppointed", kind: "check", label: "The owners never voted for its board.", about: "true if the person says nobody elected the board or the directors appointed themselves" },
    { key: "rule", kind: "text", label: "What they sent you a notice about, if anything (e.g. a boat in my driveway)", about: "what the association says is not allowed at the person's home, as a noun phrase that fits after the word about (a boat in my driveway), if it sent or threatened a notice, fine or lien over it" },
    { key: "since", kind: "text", label: "How long it has been that way (e.g. 13 years)", about: "how long that thing has been there, as a length of time (13 years), if said", when: (a) => Boolean(facts(a).rule) },
    { key: "leave", kind: "check", label: "I want to know whether my home can leave the association.", about: "true if the person wants to leave the HOA, withdraw or de-annex their lot, or asks whether there is a way out" },
    { key: "informal", kind: "check", label: "No association was ever set up. It is a group of neighbors.", about: "true if the person, or the group's own minutes, say no homeowners association was ever established or it is not a legal entity" },
    { key: "unregistered", kind: "check", label: "I looked in the state's business register and could not find it.", about: "true if the person searched the state's business or Secretary of State records and did not find the association; that alone does not make informal true" },
    { key: "noDues", kind: "check", label: "The recorded document I found says nothing about dues or an association.", about: "true if the only recorded document they found has building restrictions and nothing about an association or dues" },
    { key: "paid", kind: "check", label: "I have already paid dues.", about: "true if the person has paid the dues at least once" },
    { key: "developerHolds", kind: "check", label: "The original developer still holds the recorded restrictions.", about: "true if the person or the minutes say the developer or builder still controls or owns the declaration" },
    { key: "holder", kind: "text", exact: true, label: "The developer's name", about: "the name of the developer or company that holds the declaration, if said", when: (a) => Boolean(facts(a).developerHolds) },
    { key: "plan", kind: "text", label: "What you want to build or change (e.g. a privacy fence)", about: "what the person plans to build or change on their lot, a short noun phrase such as 'a privacy fence', if said" },
    { key: "amount", kind: "text", exact: true, label: "The amount they ask for (a number, e.g. 1250)", about: "the amount the HOA asks for, a plain number" },
    { key: "forWhat", kind: "text", label: "What the money is for, if they said (e.g. a new entrance wall)", about: "what the association says the money is for, a short noun phrase (a new entrance wall), if it is one project and not yearly dues" },
    ...SIGN,
  ],
  subject: "Request: the association's authority over my home",
  second: (a) => (facts(a).developerHolds ? { title: "To the developer who still holds the restrictions", recipient: "The developer", subject: "The recorded restrictions on my lot", body: authorityHolderLetter(facts(a)), watch: false } : facts(a).unregistered ? { title: "To the other owners: what papers do you have?", recipient: "The other owners' emails", subject: "Our association: how was it set up, and what do we want?", body: neighborsLetter(facts(a)), watch: false } : newGroup(a) ? { title: "To every other owner: who gave this group its power?", recipient: "The other owners' emails", subject: "The new association: what do your papers say, and what do we want?", body: neighborsLetter({ ...facts(a), newGroup: true }), watch: false } : null),
  covers: (a) => [/\bno (?:lien|fine|collection)\b[^.]{0,80}\b(?:while|until|before)\b/i, ...(facts(a).unregistered ? [/\b(?:articles|incorporat\w*|registered|entity|filing) \b|\b(?:articles|incorporated|bylaws)\b/i, /\b(?:calculat\w*|provision)\b/i, /\b(?:dues|money|\$\s?\d+)\b[^.]{0,60}\b(?:spent|used|go(?:es)?|went|paid for)\b/i, /\bbank (?:account|records?|statements?)\b/i] : []), ...(newGroup(a) ? [/\belect(?:ed|ion|ions)\b/i, /\b(?:invoices?|contract|bids?)\b/i] : []), ...(facts(a).rule ? [/\b(?:rule|section|provision)\b[^.]{0,80}\b(?:boat|trailer|rv|vehicle|driveway|notice|fine)s?\b/i] : [])],
  letter: (a) => authorityRequestLetter(facts(a)),
};
