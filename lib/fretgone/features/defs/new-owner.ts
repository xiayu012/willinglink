import { newOwnerJointItems, newOwnerLetter } from "@/workers/gmail/living-rules.mjs";
import { checks, SIGN, type FeatureManifest } from "../types";

// 刚买房，找不到 HOA 或物业（2026-12-18，车轮先碾后做）。不引法条。
export const newOwner: FeatureManifest = {
  id: "new-owner",
  title: "You just bought: get set up with the HOA",
  what: "You are a new owner and cannot get an answer from the HOA or manager about your account, how to pay, keys, fobs, gate codes, parking passes, the rules or who to contact: one letter that gives your closing date and asks for all of it, and for no late fees while the account is set up.",
  example: "I closed on my house on December 1, 2026 and I still have no idea how to pay my HOA dues or who the manager is, and I need a second gate remote. I'm Ana Reyes, 12 Elm Street, Oak Hollow HOA.",
  pickNote: "Only when the person's main problem is that, as a new owner, they cannot reach the association or get the basics from it (account, how to pay, keys, codes, rules, contact). Never add it just because the person recently bought: a dues increase, a fine or any other problem of a recent buyer goes to that problem's own tool alone. Someone still deciding whether to buy is not this.",
  audience: "owner",
  card: { group: "money", button: "Get set up", text: "Just bought and cannot reach the HOA about your account, keys, gate codes or the rules? One letter asks for all of it." },
  steps: [
    { title: "Tell them you are the owner now", text: "The letter gives your closing date and asks the association to update its records and write to you by email." },
    { title: "Ask for everything at once", text: "Account and how to pay, the rules and the contact person, keys, fobs, codes and passes, and the next meeting dates. With two associations, it also asks which one covers what and whose rules come first." },
    { title: "No late fees meanwhile", text: "It asks for no late fees while the account is being set up. It cites no law." },
    { title: "Other new owners?", text: "The button under the letter lets them sign a request for a welcome sheet, email reminders, and a call before anything goes to collection." },
  ],
  recipient: "Board and manager emails",
  fields: [
    { key: "closing", kind: "text", label: "Your closing date (e.g. December 1, 2026)", about: "the date the person closed on or bought the home", required: true, ask: "What was your closing date?" },
    { key: "needs", kind: "text", label: "Anything else you need (optional)", about: "anything else the new owner needs that the letter does not already ask for (it asks for the account, how to pay, rules, contact, keys, codes, passes and meeting dates). Only things for the association to send, never a note about where to send the letter" },
    { key: "two", kind: "check", label: "There are two associations (a master and a smaller one).", about: "true if the home belongs to two associations, such as a master association and a sub-association, or two associations sent bills" },
    ...SIGN,
  ],
  note: (a) => (a.two === true ? "Send this letter to each association separately. Pay both on time: they keep separate accounts." : null),
  joint: () => newOwnerJointItems(),
  subject: "New owner: account and access",
  letter: (a) => newOwnerLetter({ ...a, ...checks(a, "two") }),
};
