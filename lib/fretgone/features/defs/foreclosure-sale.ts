import { BID_LAW, saleBidMotion, saleLawyerLetter, saleNoticePage } from "@/workers/gmail/foreclosure-sale.mjs";
import { STATE } from "../common";
import { type Answers, checks, type FeatureManifest, SIGN, texts } from "../types";

// 协会自己申请的法拍快到了，怕没人来买（2026-12-23 读帖 1pdd2hi）。写法、两边的道理和法条在 foreclosure-sale.mjs。
// 收信的是协会自己的律师、董事和邻居，催董事会的那种跟进信用不上，所以 watch: false。
const vote = (a: Answers) => a.stage === "vote";
const facts = (a: Answers) => ({ ...texts(a, "state", "saleDate", "salePlace", "unit", "owed", "condition", "asked", "maxBid", "attends", "contact", "hoaName", "name", "role"), ...checks(a, "noMortgage") });

export const foreclosureSale: FeatureManifest = {
  id: "foreclosure-sale",
  title: "You are on the board: get ready for the association's foreclosure sale",
  what: "The association's lien on an owner's home is going to a foreclosure or sheriff's sale and the board fears nobody will come. Ask the association's attorney, in writing, whether the association can bid what it is owed, what happens with no bidder and what comes after; give every owner and people who buy homes one page with the public facts; and have the directors vote on the highest bid, who attends, and that no director buys.",
  example: "I'm on the board of a townhome association in Minnesota. An owner has not paid dues for two years, and the sheriff's sale of the home is on January 14, 2027. There is no mortgage and we are owed about $40,000 with interest and legal fees. The home has water damage nobody cleaned up. We asked our attorney what happens if no one comes to the sale and got no answer.",
  pickNote: "For a board whose own lien foreclosure sale is already scheduled or close. Not for reminding an owner about dues (board-dues-notice) and not for the owner who is losing the home.",
  audience: "board",
  card: { group: "money", button: "Prepare for the sale", text: "Your association's lien is going to a foreclosure sale and nobody may come? Ask your attorney the nine things to settle first, vote on a bid, and let people who buy homes know." },
  steps: (a) => vote(a) ? [
    { title: "Get the attorney's answers first", text: "The total, the cash needed that day and the authorization decide what you vote on. If they have not come, send the attorney letter above." },
    { title: "Vote and sign", text: "If the directors cannot meet in time, each can sign on their own page.", href: "/board-consent" },
    { title: "Hand over the signed motion", text: "Send it to whoever bids, the day it is signed, and ask for a written receipt. Nobody bids above the limit without another vote." },
    { title: "After the sale", text: "Outbid: ask when the money arrives and return it to the account that covered the gap. If the association won: insure the home, wait out the redemption period, then sell it at market price and report the figures to all owners." },
  ] : [
    { title: "Send the questions to the attorney today", text: `One letter, nine answers, before the sale.${typeof a.state === "string" && Object.hasOwn(BID_LAW, a.state) ? " It quotes what your state's law says and asks whether it covers your community." : ""} If there is no reply in three days, telephone the office and ask for the partner in charge.` },
    { title: "Pass on the page", text: "Once the attorney has corrected it, send the second page to every owner and to local people who buy and repair homes. It gives only what the public notice gives. Leave out who the owner is and why they fell behind." },
    { title: "Vote on a bid", text: "Come back here and choose the vote. Without a signed authorization nobody can bid for the association." },
    { title: "Leave the owner a way out", text: "Until the sale, and in many states for months after it, the owner can still pay or sell. A sale the owner arranges often pays the association sooner and in full. The letter asks the attorney to tell them so." },
  ],
  recipient: "The association's attorney, or the directors",
  fields: [
    { key: "stage", kind: "choice", label: "What do you need now?", about: "lawyer to ask the association's attorney; vote for the directors' motion on a bid", options: [{ id: "lawyer", label: "Questions for our attorney, and a page for owners and buyers" }, { id: "vote", label: "A motion for the directors: how much we bid" }] },
    { ...STATE, required: false, ask: undefined },
    { key: "saleDate", kind: "text", label: "Date of the sale (e.g. January 14, 2027 at 10 am)", about: "the date and time of the foreclosure sale, if said" },
    { key: "salePlace", kind: "text", exact: true, label: "Where it is held (from the notice of sale)", about: "where the sale is held, if said" },
    { key: "unit", kind: "text", exact: true, label: "Address of the home", about: "the address or unit being sold, if said; never the owner's name" },
    { key: "owed", kind: "text", exact: true, label: "What the association is owed, with interest and legal fees (e.g. about $40,000)", about: "the amount owed to the association, as said" },
    { key: "noMortgage", kind: "check", label: "There is no mortgage on the home, as far as we know.", about: "true if they said there is no mortgage on the home" },
    { key: "condition", kind: "text", label: "Condition of the home (e.g. water damage that was not cleaned up)", about: "the known condition of the home, as a short noun phrase; nothing about the owner" },
    { key: "asked", kind: "text", label: "What you already asked the attorney (e.g. on December 3 we asked what happens if nobody comes, with no answer)", about: "what the board already asked the attorney and whether they answered, if said", when: (a) => !vote(a) },
    { key: "maxBid", kind: "text", exact: true, label: "Highest bid (leave blank for the amount owed)", about: "the highest amount the association would bid, if said", when: vote },
    { key: "attends", kind: "text", label: "Who bids for the association (leave blank for its attorney)", about: "who attends and bids for the association, if said", when: vote },
    { key: "contact", kind: "text", exact: true, label: "Email or phone for questions about the community", about: "a contact for questions about the community, if said", when: (a) => !vote(a) },
    ...SIGN.filter((f) => f.key !== "home"),
    { key: "role", kind: "text", label: "Your role (e.g. President)", about: "the sender's role on the board, if said" },
  ],
  defaults: { stage: "lawyer" },
  lawSwept: true,
  watch: false,
  subject: (a) => (vote(a) ? "Motion: the association's bid at the foreclosure sale" : "Answers needed before the foreclosure sale"),
  second: (a) => (vote(a) ? null : { title: "For every owner and people who buy homes", recipient: "All owners, and local home buyers", subject: "A home in our community will be sold at a public sale", body: saleNoticePage(facts(a)), watch: false }),
  // 九个问题里已经有的，不换个说法再问。
  covers: (a) => (vote(a) ? [] : [/\b(?:bid|bidder|credit)\b/i, /\b(?:redeem|redemption)\b/i, /\b(?:title|liens?|taxes)\b/i, /\b(?:postpone|resched\w*|no one|nobody)\b/i, /\b(?:advertis\w*|publici\w*|notice)\b/i]),
  letter: (a) => (vote(a) ? saleBidMotion(facts(a)) : saleLawyerLetter(facts(a))),
};
