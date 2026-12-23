import { boardWelcomeLetter, DUES_FREQUENCY } from "@/workers/gmail/board-welcome-letter.mjs";
import { choicesOf, SIGN, type FeatureManifest } from "../types";

// 董事会这一侧：每次有新业主搬进来就发的欢迎信（2026-12-20，网页访客请求 #11）。不引法条，不编会费和规矩。
// 栏位顺序有意安排：协会通用的内容在前（每次都一样），新业主的名字、门牌、入住日期在后（每次只改这几项）。
export const boardWelcomeLetterFeature: FeatureManifest = {
  id: "board-welcome-letter",
  title: "You are on the board: welcome a new owner",
  what: "A warm welcome letter from a board member or manager to a new owner: dues amount, how often and when they are due, how to pay, the main community rules, who to contact for routine matters and how to reach the board. Only what the sender writes goes in.",
  example: "We have a new owner, Maria Lopez, moving into 22 Birch Lane on January 5. Dues are $250 a month, due on the 1st, paid through the owner portal. Main rules: quiet hours 10 pm to 7 am, trash cans in after pickup day, no parking on the grass. Routine questions go to Summit Management at help@summitmgmt.com, and the board is at board@birchhoa.org. I'm Robert Kim, Secretary, Birch Hollow HOA.",
  pickNote: "Only when a board member or manager wants to welcome a new owner and give them the basics. Not for a new owner asking the association for setup information (that is new-owner), and not for unpaid dues (that is board-dues-notice).",
  audience: "board",
  card: { group: "board", button: "Write the welcome letter", text: "A new owner is moving in? Write one friendly letter with dues and how to pay, the main rules, who to call for everyday questions and how to reach the board. Only what you enter goes in." },
  steps: [
    { title: "Fill in the community basics", text: "Dues, the rules you want to highlight and the contacts are the same for every new owner. Change only the owner's name, unit and move-in date each time." },
    { title: "Nothing made up", text: "The letter uses only what you enter. Anything left blank is left out. It is a welcome, not a payment notice, and it cites no law." },
    { title: "Review and send", text: "Read it over, change what you like, and send it from your own email." },
  ],
  recipient: "New owner email",
  fields: [
    { key: "duesAmount", kind: "text", exact: true, label: "Dues amount (e.g. 250)", about: "the regular dues or assessment amount, as said" },
    { key: "duesFrequency", kind: "choice", options: choicesOf(DUES_FREQUENCY), label: "How often dues are paid", about: "how often dues are paid, if said" },
    { key: "duesDue", kind: "text", label: "When dues are due (e.g. on the 1st of each month)", about: "when dues are due, if said" },
    { key: "howToPay", kind: "text", label: "How to pay (e.g. through the owner portal or by check to the HOA office)", about: "how owners pay dues, if said" },
    { key: "rules", kind: "text", long: true, label: "The main rules to highlight, one per line", about: "the main community rules the sender wants to highlight, only as the sender stated them" },
    { key: "documents", kind: "text", label: "Where to find the governing documents (a link or place)", about: "where the owner can find the governing documents, if said", more: true },
    { key: "routineContact", kind: "text", exact: true, label: "Who to contact for routine matters (name and email or phone)", about: "who handles routine matters such as the manager, with contact details, if said" },
    { key: "boardContact", kind: "text", exact: true, label: "How to reach the board (an email or phone)", about: "how owners can reach the board, if said" },
    { key: "meetings", kind: "text", label: "When the board meets (e.g. second Tuesday of each month)", about: "when board meetings are held, if said", more: true },
    { key: "owner", kind: "text", exact: true, label: "The new owner's name", about: "the new owner's name, if said" },
    { key: "unit", kind: "text", exact: true, label: "The new owner's unit or address", about: "the new owner's unit or address, if said" },
    { key: "moveIn", kind: "text", label: "Move-in date (e.g. January 5)", about: "the new owner's move-in or closing date, if said" },
    ...SIGN.filter((f) => f.key !== "home"),
    { key: "role", kind: "text", label: "Your role (e.g. Secretary or Community Manager)", about: "the sender's role, if said" },
  ],
  subject: (a) => `Welcome to ${typeof a.hoaName === "string" && a.hoaName.trim() ? a.hoaName.trim() : "the community"}`,
  watch: false,
  noAsks: true,
  letter: (a) => boardWelcomeLetter({ ...a }),
};
