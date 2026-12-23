import { angryOwnerLetter, neighborTargetedLetter, officialAddressNotice, sharedPlaceNotice } from "@/workers/gmail/angry-owner.mjs";
import { checks, SIGN, texts, type Answers, type FeatureManifest } from "../types";

// 董事会这一侧：一位业主反复冲董事发火（2026-12-23，r/HOA 1kf26af）。原来网站 AI 只有禁止令可用，把写长信、说要写文章、收委托票都写进了要宣誓的法院陈述。
// 全体董事一起回一次实事，定一个渠道和节奏，写明业主权利不变；有人用像协会的地址收委托票时，另给全体业主一份说明。
// 不引法条，不罚款，不发律师函：业主批评董事会是他的权利，各州有反报复的法律（见 board-conduct）。
// 同一天补上另一种（r/HOA 8jzowi）：被骂的是邻居和访客。原来网站只给禁止令和改章程，董事会自己能做的第一步没有。
// 街道是市里的，协会管不了谁停；能做的是说清那个地方不归哪一户，请那一户停下，再给每一户一份说明。
// 有种族言论时，步骤里提醒联邦公平住房规则 24 CFR 100.7(a)(1)(iii)：协会知道了、又有权力纠正却不管，可能要担责；权力多大看章程。信里不引，免得像威胁。
const atNeighbors = (a: Answers) => a.neighbors === true;
const atBoard = (a: Answers) => !atNeighbors(a);

export const angryOwner: FeatureManifest = {
  id: "angry-owner",
  title: "You are on the board: someone keeps attacking you or your neighbors",
  what: "An owner shouts at a director, turns up at their home or floods the board and manager with angry messages. One calm letter from the whole board answers the facts once, sets one written channel and a reply time, asks the owner not to come to directors' homes, and says plainly that the owner keeps every right. If someone used an address that looks like the association's, you also get a notice to all owners. When the person goes after neighbors or guests instead, for example over a parking spot that is not theirs, the letter says whose place it is, what was reported and what must stop, and a second notice tells every home what to do.",
  example: "I'm Lee Park, secretary of Fern Ridge HOA in Oregon. Owners approved our siding loan 59 to 3. One owner, Ms. Hale, came to our president's house and screamed at him, and she emails the board and the manager long angry messages every day. We want one letter that stops this without making it worse.",
  pickNote: "For a director, their family or a manager dealing with an owner who is angry, rude or relentless about association business but has not threatened anyone. Also for a board whose resident yells at neighbors or guests, leaves notes or claims a shared or public spot as theirs: set neighbors; offer it beside harassment-order, which only the person targeted can file. Threats, following, or coming back after being told not to: harassment-order. A rule the owner broke: board-violation-notice. A records request inside the angry emails still has to be answered: records-reply.",
  audience: "board",
  card: { group: "board", button: "Set one channel", text: "Someone yells at directors, or at neighbors and guests? One calm letter from the whole board says what must stop and how to reach you, and every home can get a short notice too." },
  steps: (a) => atNeighbors(a) ? [
    { title: "Check whose place it is", text: "Look at the plat, or ask the city who owns the street. On a public street the city decides who may park, and in several states an association has little or no say there. Do not have anyone's car towed from it." },
    { title: "Send both papers the same day", text: "The letter goes to the owner of that home, even if a relative or tenant is doing it. The notice goes to every home and names no one." },
    { title: "Let each neighbor keep their own record", text: "Date, time, words, photos of notes. If it becomes threats or keeps going, the person targeted can use “Someone threatens or harasses you”. The board cannot file that for them." },
    ...(a.bias === true ? [{ title: "Take remarks about race seriously", text: "Under a federal fair housing rule (24 CFR 100.7), an association that knows about discriminatory harassment and has the power to correct it can be responsible if it does nothing. How much power you have depends on your documents. Keep the reports and your answer, and ask the association's lawyer what more to do." }] : []),
    { title: "Leave the amendment for later", text: "A new parking rule needs an owners' vote and would not stop the shouting. If your documents already have a nuisance rule and this goes on, use “Handle a rule violation”." },
  ] : [
    { title: "Let the board send it, not the target", text: "Have the directors agree to the letter, and have someone other than the person being shouted at sign it. It stops being one person's fight." },
    { title: "Answer the facts once", text: "Say what was decided and how. If the owner points to a real mistake, fix it and say so." },
    { title: "Then keep to it", text: "One channel, one reply to each new question, on time. Keep every message, and write down dates of visits and calls. Records requests and repair reports still need their normal answer." },
    { title: "If it turns into threats", text: "Danger now: call 911. If the person threatens someone, follows them or comes back to the house, use “Someone threatens or harasses you”. Angry emails and criticism alone are usually not enough for that." },
  ],
  recipient: "The owner's email (copy the board)",
  fields: [
    { key: "neighbors", kind: "check", label: "They go after neighbors or guests, not the board.", about: "true if the shouting, notes or threats are aimed at neighbors, residents or guests rather than at directors, the manager or the board" },
    { key: "owner", kind: "text", exact: true, label: "The owner's name (e.g. Ms. Hale)", about: "the name of the owner of that home, if said, even when a relative or tenant is the one doing it" },
    { key: "topic", kind: "text", label: "What it is about (e.g. the siding assessment)", about: "the association matter the owner is angry about, as a short phrase that follows 'about'", required: true, requiredWhen: atBoard, ask: "What is the owner angry about?", when: atBoard },
    { key: "facts", kind: "text", long: true, label: "The facts, once (e.g. the owners approved the loan 59 to 3; three other bids were higher)", about: "the facts that answer the owner: what was decided, by whom, the vote, why; only what the person said, calm, no remarks about the owner", when: atBoard },
    { key: "incident", kind: "text", long: true, label: "What must not happen again (e.g. on April 20 you came to a director's home and shouted at him)", about: "the conduct toward directors that should stop, as one plain sentence addressed to the owner as 'you', with the date if said; no insults, no motives. Leave out emails, criticism, articles, campaigning and collecting proxies: those are allowed", when: atBoard },
    { key: "atHome", kind: "check", label: "They came to a director's home.", about: "true if the owner came to a director's home about association business", when: atBoard },
    { key: "contact", kind: "text", exact: true, label: "Where they should write from now on (one email address)", about: "the one address for association business, only if said" },
    { key: "every", kind: "text", label: "When you will answer (blank: within 14 days)", about: "how fast or how often the board will answer, if said, as a phrase such as 'within 10 days'", when: atBoard },
    { key: "lookalike", kind: "text", exact: true, label: "An address used on forms that looks like yours but is not", about: "an email address or name used on proxies, ballots or messages that looks like the association's but is not, exactly as said", when: atBoard },
    { key: "place", kind: "text", label: "The place they claim (e.g. the curb space by the mailbox)", about: "the shared or public place the person claims as theirs, as a short noun phrase starting with 'the', if said", when: atNeighbors },
    { key: "whyOpen", kind: "text", label: "Why it is open to everyone (e.g. the street belongs to the city, and parking is first come, first served)", about: "why no single home owns that place, as one plain sentence, only what the person said", when: atNeighbors },
    { key: "reported", kind: "text", long: true, label: "What was reported (e.g. someone from your home shouted at guests who parked there and left notes on two cars)", about: "what was done to neighbors or guests, as one or two plain sentences addressed to the owner, who may not be the one doing it ('your mother', 'someone from your home'), with dates if said; no insults, no motives, and do not say which neighbor complained", required: true, requiredWhen: atNeighbors, ask: "What did they do to your neighbors or guests?", when: atNeighbors },
    { key: "touched", kind: "check", label: "They touched or damaged a car or belongings.", about: "true if the person touched, kicked, blocked or damaged someone's car or belongings", when: atNeighbors },
    { key: "bias", kind: "check", label: "They made remarks about race, religion, origin or disability.", about: "true if the person made remarks about race, religion, national origin or disability", when: atNeighbors },
    ...SIGN.filter((f) => f.key !== "home"),
    { key: "role", kind: "text", label: "Your role (e.g. Secretary)", about: "the sender's role on the board or as manager, if said" },
  ],
  subject: (a) => atNeighbors(a) ? "From the board: how neighbors and guests are treated" : "From the board: our answer, and how to reach us",
  noAsks: true,
  watch: false,
  second: (a) => {
    if (atNeighbors(a)) {
      const all = sharedPlaceNotice(texts(a, "place", "whyOpen", "contact", "hoaName"));
      return all ? { title: "To every home: who may use it, and what to do", recipient: "Every home", subject: "A shared space, and what to do if someone claims it", body: all } : null;
    }
    const body = officialAddressNotice(texts(a, "lookalike", "contact", "hoaName"));
    return body ? { title: "To all owners: which address is the association's", recipient: "All owners", subject: "Check who your forms go to", body } : null;
  },
  letter: (a) => atNeighbors(a)
    ? neighborTargetedLetter({ ...texts(a, "owner", "place", "whyOpen", "reported", "contact", "hoaName", "name", "role"), ...checks(a, "touched", "bias") })
    : angryOwnerLetter({ ...texts(a, "owner", "topic", "facts", "incident", "contact", "every", "hoaName", "name", "role"), ...checks(a, "atHome") }),
};
