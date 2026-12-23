import { changeRestrictionsLetter, planToNeighborsLetter } from "@/workers/gmail/old-restrictions.mjs";
import { type Answers, checks, type FeatureManifest, SIGN, texts } from "../types";

// 没有协会，地上却登记着一份几十年前的限制（2026-12-23，r/HOA 1hykg9f；同类 yidxf8、uh4znt、1842cox）。
// 原来网站拿 authority-request 写给不存在的董事会，还谈会费和留置权。没有协会时，能反对和能签字的都是邻居，所以两封都写给邻居。
// 先读文件，不惊动人；要动工就只问挨着的几家；真想改限制再问全体，人数够了才请律师出正式文件。
// 不引法条：各州对老限制多少年失效、怎么续期规定不同，还没有逐州查，步骤里只提醒去问。
const facts = (a: Answers) => ({ ...texts(a, "plan", "clauses", "recorded", "homes", "share", "name", "home"), ...checks(a, "committee") });
const onlyChange = (a: Answers) => !facts(a).plan && Boolean(facts(a).clauses);

export const oldRestrictions: FeatureManifest = {
  id: "old-restrictions",
  title: "No HOA, but old recorded restrictions on your lot",
  what: "There is no association, yet a declaration recorded decades ago still limits what you may build or keep, or wants approval from a committee nobody can find. Show your plan to the closest neighbors and get their signed word that they do not object, and ask all owners whether enough of them would sign to remove only the outdated parts, without creating an HOA.",
  example: "We have no HOA, but I found a declaration of restrictions from the 1960s that covers my lot and about 40 others. It says exterior additions need approval from an architectural committee, and nobody knows of one. It renews unless 51% of the lot owners vote to change it. I want to add a room at the back. I'm Ana Ruiz, 18 Linden Way.",
  pickNote: "For an owner with recorded covenants or deed restrictions and no working association: whether to ignore them, how to get a project approved when the committee is gone, or how to remove them with the neighbors. If a group or company claims to be the association or asks for money: authority-request. If a working association exists: change-request or amendment.",
  audience: "owner",
  card: { group: "approvals", button: "Settle it with neighbors", text: "No HOA, but an old recorded paper limits your home? Show neighbors your plan before you build, or ask them to help remove the outdated parts." },
  steps: [
    { title: "Read the recorded paper first", text: "This alerts no one. Get the full copy and every amendment from the county recorder. Look for what happens if the committee does not answer, since many say a request counts as approved after a set number of days. Then look for who appoints the committee, and for when and by how many owners the paper can be changed: some allow it only at the end of a renewal period." },
    { title: "If the paper names a committee address, write there too", text: "Send your plan to it with proof of mailing, even if nobody has answered there for years. If the paper has a deadline for the committee, that date starts it." },
    { title: "Before you build, ask only the closest neighbors", text: "Attach a simple drawing: the letter says there is one. With no association, another owner on the same paper may still be able to go to court over it. A signed line from the homes that see your project makes that less likely. It is not the committee's approval, and it does not bind owners who did not sign." },
    { title: "Ask everyone only if you want the paper changed", text: "Count the yes answers first. If there are enough, a lawyer or title company writes the short document, owners sign it the way the county requires, and it is recorded. If there are too few, nothing has changed." },
    { title: "Ask a local real estate lawyer one question", text: "Does this paper still bind my lot? States differ on how long old restrictions last. If it has words about race or religion, ask the county recorder how to have them struck." },
  ],
  recipient: "The closest neighbors",
  fields: [
    { key: "plan", kind: "text", label: "What you want to build or change (e.g. a 12 by 16 foot room at the back)", about: "what the person plans to build or change, as a short noun phrase, if said" },
    { key: "committee", kind: "check", label: "The paper asks for a committee's approval, and nobody can find the committee.", about: "true if the restrictions call for approval by an architectural or similar committee and the person knows of no member" },
    { key: "clauses", kind: "text", long: true, label: "The parts you want removed (e.g. exterior additions need a committee's approval, and chickens are not allowed)", about: "the restrictions the person wants gone, as a plain clause that follows 'it says that', only if they want to change or remove any", required: true, requiredWhen: (a) => !facts(a).plan, ask: "Which parts of the old paper do you want changed, or what do you want to build?" },
    { key: "recorded", kind: "text", label: "When it was recorded (e.g. the 1960s)", about: "the year or decade the declaration was recorded, as it fits after the word from ('1967', 'the 1960s'), if said" },
    { key: "homes", kind: "text", label: "How many lots it covers (e.g. about 40 lots)", about: "how many lots the declaration covers, as a phrase such as 'about 40 lots', if said" },
    { key: "share", kind: "text", label: "Who must agree to change it (e.g. 51% of the lot owners)", about: "the share of owners the paper requires to change or end it, as a phrase that fits before the word agree, if said" },
    ...SIGN.filter((f) => f.key !== "hoaName"),
  ],
  subject: (a) => (onlyChange(a) ? "Our old recorded restrictions: would you sign to change them?" : "My plan, before I start"),
  noAsks: true,
  watch: false,
  second: (a) => {
    const body = onlyChange(a) ? "" : changeRestrictionsLetter(facts(a));
    return body ? { title: "Only if you want the paper changed: to every owner on it", recipient: "Every owner the paper covers", subject: "Our old recorded restrictions: would you sign to change them?", body, watch: false } : null;
  },
  letter: (a) => (onlyChange(a) ? changeRestrictionsLetter(facts(a)) : planToNeighborsLetter(facts(a))),
};
