import { angryOwnerLetter, officialAddressNotice } from "@/workers/gmail/angry-owner.mjs";
import { checks, SIGN, texts, type FeatureManifest } from "../types";

// 董事会这一侧：一位业主反复冲董事发火（2026-12-23，r/HOA 1kf26af）。原来网站 AI 只有禁止令可用，把写长信、说要写文章、收委托票都写进了要宣誓的法院陈述。
// 全体董事一起回一次实事，定一个渠道和节奏，写明业主权利不变；有人用像协会的地址收委托票时，另给全体业主一份说明。
// 不引法条，不罚款，不发律师函：业主批评董事会是他的权利，各州有反报复的法律（见 board-conduct）。
export const angryOwner: FeatureManifest = {
  id: "angry-owner",
  title: "You are on the board: an owner keeps attacking you",
  what: "An owner shouts at a director, turns up at their home or floods the board and manager with angry messages. One calm letter from the whole board answers the facts once, sets one written channel and a reply time, asks the owner not to come to directors' homes, and says plainly that the owner keeps every right. If someone used an address that looks like the association's, you also get a notice to all owners.",
  example: "I'm Lee Park, secretary of Fern Ridge HOA in Oregon. Owners approved our siding loan 59 to 3. One owner, Ms. Hale, came to our president's house and screamed at him, and she emails the board and the manager long angry messages every day. We want one letter that stops this without making it worse.",
  pickNote: "For a director, their family or a manager dealing with an owner who is angry, rude or relentless about association business but has not threatened anyone. Threats, following, or coming back after being told not to: harassment-order. A rule the owner broke: board-violation-notice. A records request inside the angry emails still has to be answered: records-reply.",
  audience: "board",
  card: { group: "board", button: "Set one channel", text: "An owner yells at directors or floods the board with angry messages? One calm letter from the whole board answers once, sets how to write to you from now on, and keeps the owner's rights intact." },
  steps: [
    { title: "Let the board send it, not the target", text: "Have the directors agree to the letter, and have someone other than the person being shouted at sign it. It stops being one person's fight." },
    { title: "Answer the facts once", text: "Say what was decided and how. If the owner points to a real mistake, fix it and say so." },
    { title: "Then keep to it", text: "One channel, one reply to each new question, on time. Keep every message, and write down dates of visits and calls. Records requests and repair reports still need their normal answer." },
    { title: "If it turns into threats", text: "Danger now: call 911. If the person threatens someone, follows them or comes back to the house, use “Someone threatens or harasses you”. Angry emails and criticism alone are usually not enough for that." },
  ],
  recipient: "The owner's email (copy the board)",
  fields: [
    { key: "owner", kind: "text", exact: true, label: "The owner's name (e.g. Ms. Hale)", about: "the owner's name, if said" },
    { key: "topic", kind: "text", label: "What it is about (e.g. the siding assessment)", about: "the association matter the owner is angry about, as a short phrase that follows 'about'", required: true, ask: "What is the owner angry about?" },
    { key: "facts", kind: "text", long: true, label: "The facts, once (e.g. the owners approved the loan 59 to 3; three other bids were higher)", about: "the facts that answer the owner: what was decided, by whom, the vote, why; only what the person said, calm, no remarks about the owner" },
    { key: "incident", kind: "text", long: true, label: "What must not happen again (e.g. on April 20 you came to a director's home and shouted at him)", about: "the conduct toward directors that should stop, as one plain sentence addressed to the owner as 'you', with the date if said; no insults, no motives. Leave out emails, criticism, articles, campaigning and collecting proxies: those are allowed" },
    { key: "atHome", kind: "check", label: "They came to a director's home.", about: "true if the owner came to a director's home about association business" },
    { key: "contact", kind: "text", exact: true, label: "Where they should write from now on (one email address)", about: "the one address for association business, only if said" },
    { key: "every", kind: "text", label: "When you will answer (blank: within 14 days)", about: "how fast or how often the board will answer, if said, as a phrase such as 'within 10 days'" },
    { key: "lookalike", kind: "text", exact: true, label: "An address used on forms that looks like yours but is not", about: "an email address or name used on proxies, ballots or messages that looks like the association's but is not, exactly as said" },
    ...SIGN.filter((f) => f.key !== "home"),
    { key: "role", kind: "text", label: "Your role (e.g. Secretary)", about: "the sender's role on the board or as manager, if said" },
  ],
  subject: "From the board: our answer, and how to reach us",
  noAsks: true,
  watch: false,
  second: (a) => {
    const body = officialAddressNotice(texts(a, "lookalike", "contact", "hoaName"));
    return body ? { title: "To all owners: which address is the association's", recipient: "All owners", subject: "Check who your forms go to", body } : null;
  },
  letter: (a) => angryOwnerLetter({ ...texts(a, "owner", "topic", "facts", "incident", "contact", "every", "hoaName", "name", "role"), ...checks(a, "atHome") }),
};
