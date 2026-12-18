import { STR_SIDES, shortTermRentalLetter } from "@/workers/gmail/living-rules.mjs";
import { choicesOf, SIGN, type FeatureManifest } from "../types";

// 短租（Airbnb 之类）：自己想做，或邻居在做（2026-12-18，车轮先碾后做）。长租限制另有“出租”功能。不引法条。
export const shortTermRental: FeatureManifest = {
  id: "short-term-rental",
  title: "Short-term rentals: yours or next door",
  what: "The HOA bans or fines short stays such as Airbnb and you want to host, or a neighbor's home is rented by the night: ask in writing for the exact rental rule, its minimum lease term and the date it was adopted, whether it reaches owners who bought earlier, or what the association will do about the home.",
  example: "I have rented my condo to guests for week-long stays since 2022, and now the HOA says short-term rentals are banned and is threatening a fine. I acquired title on May 2, 2021. I'm Ana Reyes, Unit 4B, Oak Hollow Condominium Association.",
  pickNote: "For stays of days or weeks (Airbnb, VRBO, vacation rental), whether the person is the host or a neighbor of one. A cap or ban on ordinary long-term renting goes to the rental tool.",
  audience: "owner",
  card: { group: "approvals", button: "Ask about short stays", text: "The HOA bans Airbnb-style stays, or a neighbor's home is rented by the night? Ask for the exact rule, when it was adopted, and what happens next." },
  steps: [
    { title: "Ask for the rule and its date", text: "Short-stay bans are often recent. The letter asks for the wording, the minimum lease term, and when the rule was adopted and recorded." },
    { title: "If you are the host", text: "It asks whether the rule reaches owners who bought before it, what registration or insurance is required, and for no fine meanwhile." },
    { title: "If it is a neighbor", text: "It asks what the association has done and will do, and whom to report each new stay to. It cites no law." },
  ],
  recipient: "Board and manager emails",
  fields: [
    { key: "side", kind: "choice", label: "Which is it?", about: "host if the person wants to rent their own home short-term; neighbor if a neighbor's home is rented short-term", options: choicesOf(STR_SIDES as Record<string, string>), required: true, ask: "Is it your own home you want to rent for short stays, or a neighbor's?" },
    { key: "details", kind: "text", long: true, label: "What is happening, in a sentence", about: "what is happening with the short-term rental, short, in the person's words" },
    { key: "acquired", kind: "text", label: "The date you acquired title (optional)", about: "when the person acquired title to their home, if said", when: (a) => a.side !== "neighbor" },
    ...SIGN,
  ],
  subject: "Request: the rule on short-term rentals",
  letter: (a) => shortTermRentalLetter({ ...a, side: typeof a.side === "string" ? a.side : "" }),
};
