import { poolKeysJointItems, poolKeysLetter, returnKeyNote } from "@/workers/gmail/pool-keys.mjs";
import { type FeatureManifest, SIGN, texts } from "../types";

// 搬走的、不交钱的人拿着旧钥匙用泳池（2026-12-23，r/HOA 1lnss16）。设计理由在 workers/gmail/pool-keys.mjs 开头。不引法条。
export const poolKeys: FeatureManifest = {
  id: "pool-keys",
  title: "People who don't pay use the pool",
  what: "Families who sold and moved away, or who never pay, still have a key or fob to the pool, gym or clubhouse. One letter asks the board that runs it to get the key back, collect keys at every sale and count who holds one, then compare written prices for new locks and fobs and vote. A friendly note asks the family that moved away to return the key. Works when two associations share the pool.",
  example: "I'm a director of our HOA. We share a pool with the HOA next door, and their board runs it. A family that sold their house kept the key and was swimming yesterday. They say new locks cost $5,600 and it is not worth it for a few families. I want fobs. The meeting is Wednesday.",
  pickNote: "For an owner or director when former owners, non-payers or outsiders get into a shared amenity with old or copied keys, or the board is deciding between new locks and fobs. Prefer it to board-proposal for this. Someone who is locked out themselves: access-cutoff.",
  audience: "both",
  card: { group: "board", button: "Sort out the pool keys", text: "Families who moved away still use the pool? Get the key back, count who holds one, then compare new locks and fobs with real prices." },
  steps: [
    { title: "Start with what costs nothing", text: "The letter agrees that a new lock may not be worth it for a few families, and asks to count first. That is an easy vote, and the count makes the next one easy too." },
    { title: "Let the board that runs it send the note", text: "The note to the family that moved away treats the key as forgotten. Give it to the board that holds the keys, so that the family hears from one person only." },
    { title: "Let other homes sign", text: "Use the button under the letter. If two associations share the pool, ask owners on both sides, because both pay for it." },
    { title: "Compare the prices on one page", text: "New locks do not help if the next family leaves with a key again. Ask each seller what it costs to shut off one key, and whether the gate can lock itself at night." },
    { title: "Vote, then tell every home", text: "Say what was decided, what happens to old keys and on which date, and who to call for a replacement." },
  ],
  recipient: "The board that runs the pool, and its manager",
  fields: [
    { key: "place", kind: "text", label: "What they are using (e.g. the pool)", about: "the shared place, as a short noun phrase starting with the", required: true, ask: "Which shared place are they using?" },
    { key: "left", kind: "text", long: true, label: "The family that moved away and what you saw (optional)", about: "a family that sold or moved away and still has a key, and what was seen, as a short clause without their name, only what was said" },
    { key: "others", kind: "text", long: true, label: "Others who use it without paying (optional)", about: "other people who use it without paying, as a short clause without names, only what was said" },
    { key: "quote", kind: "text", label: "A price you were told, and what it was for", about: "a price that was named and exactly what it was for, such as $5,600 to rekey the gate; never attach it to a different option" },
    { key: "yearly", kind: "text", label: "What the lock costs now (e.g. $250 a year to lock and unlock it)", about: "what is paid now to run the lock, if said" },
    { key: "idea", kind: "text", label: "What you would choose (e.g. fobs)", about: "the solution the person prefers, as a short noun phrase, if said" },
    { key: "meeting", kind: "text", label: "When the board meets (e.g. Wednesday, June 3)", about: "the day of the meeting where this comes up, if said" },
    { key: "shared", kind: "check", label: "Two associations share it", about: "true if two associations share the place or its cost" },
    { key: "keeper", kind: "text", exact: true, label: "The association or committee that runs it", about: "the name of the association or committee that controls the place, if said" },
    { key: "role", kind: "text", label: "Your role, if you are on a board (e.g. director)", about: "the sender's role on a board, one or two words, only if said" },
    ...SIGN,
  ],
  subject: (a) => `Keys to ${texts(a, "place").place || "the pool"}: count first, then decide on the lock`,
  covers: () => [/insur/i, /how many keys|count/i, /agreement/i, /quote|price/i],
  second: (a) => texts(a, "left").left ? { title: "To the family that moved away: once the board that runs it agrees", recipient: "The family that moved away", subject: "Your key", body: returnKeyNote(texts(a, "place", "hoaName", "name")), watch: false } : null,
  joint: (a) => poolKeysJointItems({ place: texts(a, "place").place, shared: a.shared === true }),
  letter: (a) => poolKeysLetter({ ...texts(a, "place", "left", "others", "quote", "yearly", "idea", "meeting", "keeper", "role", "hoaName", "name", "home"), shared: a.shared === true }),
};
