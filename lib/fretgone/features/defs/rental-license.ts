import { LICENSE_SIDES, licenseBoardLetter, licenseLandlordLetter, licenseReport } from "@/workers/gmail/rental-license.mjs";
import { type Answers, checks, choicesOf, SIGN, texts, type FeatureManifest } from "../types";

// 没有出租许可就把房子租出去（2026-12-23，r/HOA 12ektno、1hhskoa）。设计理由在 rental-license.mjs：查许可的是市、县，协会只管自己存的副本。
const facts = (a: Answers) => ({ ...texts(a, "side", "homes", "city", "rule", "docs", "trouble", "hoaName", "name", "home"), ...checks(a, "checked", "directors") });
const board = (a: Answers) => a.side === "board";

export const rentalLicense: FeatureManifest = {
  id: "rental-license",
  title: "Homes rented without a license",
  what: "Homes in the community are rented without the license the city or county requires, or during a pause on new rentals, and the HOA does not keep the leases and licenses its rules call for. It writes to the city or county licensing office to check each address, and a second letter gets the association to collect the copies from every owner who rents.",
  example: "Our city paused new rental licenses, but townhomes in Elm Court keep turning into rentals, 14 and 22 Elm Court since October. The bylaws say the HOA keeps a copy of each lease and rental license. The management company says to ask the board, and nobody knows who is on it. I'm Ann Lee, 3 Elm Court.",
  pickNote: "When the complaint is that homes are rented without a city or county license or registration, or that the association does not keep track of who rents. Stays of days or weeks: short-term-rental. The person's own home and the association's permission to rent it: rental-request. Tenants who are loud or leave trash: neighbor-rules. A board that wants a new limit on rentals: amendment-vote.",
  audience: "both",
  card: { group: "approvals", button: "Check the licenses", text: "Homes rented without the license your city requires? Ask the licensing office to check each address, and ask the association to collect the copies its rules call for." },
  steps: (a) => [
    { title: "See whether your city or county licenses rentals", text: "Search for its name and “rental license”. Many have a list you can search by address. If yours has no such license, skip the first letter and send only the second." },
    { title: "The licensing office checks, not you", text: "Send the addresses and what you saw: a rental listing, a sign, new tenants. The office can see at once whether there is a license. Some homes will have one from before the rule." },
    board(a)
      ? { title: "Write to every owner who rents", text: "Send the second letter to all of them on the same day, directors too. Send the first letter only for homes that stay silent." }
      : { title: "Ask the association for its part", text: "The manager acts on the board’s instructions, so the letter goes to both. It asks for numbers, not for your neighbors’ leases." },
    { title: "Your report may become public", text: "Some offices take reports without a name. Ask first if that matters to you." },
    ...(board(a) ? [] : [{ title: "Nobody knows who is on the board?", text: "Ask for the election result and the list of directors with “The board does not hold or announce meetings”.", href: "/#open-meetings-preview" }]),
  ],
  recipient: "The city or county rental licensing office",
  fields: [
    { key: "side", kind: "choice", label: "Who is writing?", options: choicesOf(LICENSE_SIDES), about: "board only if the person is a director or the manager now; a former director is an owner" },
    { key: "homes", kind: "text", long: true, required: true, ask: "Which homes are rented, and what did you see?", label: "The homes, one on each line (e.g. 14 Elm Court, listed for rent in October)", about: "each address with what the person saw that shows it is rented, one per line; only addresses they gave; no tenant names and nothing about who the tenants are" },
    { key: "checked", kind: "check", label: "I looked in the public list and found no license.", about: "true only if the person says they searched the license list" },
    { key: "city", kind: "text", exact: true, label: "City or county", about: "the city or county, if said" },
    { key: "rule", kind: "text", long: true, label: "The local rule, if you know it (e.g. the city paused new rental licenses in 2024)", about: "what the person says the city or county requires of rentals, in one short clause; only what they said" },
    { key: "docs", kind: "text", long: true, label: "What your documents say (e.g. the bylaws require a copy of the lease and license on file)", about: "what the person says the bylaws or CC&Rs require about rentals, in one short clause" },
    { key: "trouble", kind: "text", long: true, label: "What it means for the homes around (e.g. a roof leak nobody could reach the owner about)", about: "a concrete effect on shared walls, roofs, insurance or safety that the person named; leave out opinions about renters" },
    { key: "directors", kind: "check", label: "Some directors rent out homes too.", about: "true if the person says a director or the president rents out a home in the community", when: (a) => !board(a) },
    ...SIGN,
  ],
  // 收信的是政府部门：不抄送我们，跟进信的措辞也是写给协会的。
  watch: "remind",
  subject: "Please check: rental licenses for these addresses",
  second: (a) =>
    board(a)
      ? { title: "To every owner who rents out a home", recipient: "Emails of the owners who rent", subject: "Please send us your rental license and contact details", body: licenseLandlordLetter(facts(a)) }
      : { title: "To the board and the manager", recipient: "Board and manager emails", subject: "Request: records of rented homes", body: licenseBoardLetter(facts(a)) },
  letter: (a) => licenseReport(facts(a)),
};
