import { homeBusinessLetter } from "@/workers/gmail/living-rules.mjs";
import { SIGN, type FeatureManifest } from "../types";

// HOA 说不许在家办公或做生意（2026-12-18，车轮先碾后做）。不引法条。
export const homeBusiness: FeatureManifest = {
  id: "home-business",
  title: "The HOA says you cannot work from home",
  what: "A home office, a daycare, clients or deliveries coming to your home is said to break the residential-use rule: ask in writing for the exact provision, what about your activity it prohibits, the complaint, how it is applied to others who work from home, and propose limits so it can continue.",
  example: "I run a small in-home daycare for four children and the HOA manager sent me a letter saying it is a business and a nuisance and must stop. I could limit drop-off to between 7 and 8 in the morning. I'm Ana Reyes, 12 Elm Street, Oak Hollow HOA.",
  pickNote: "When the association objects to work or a business carried on in the person's home. A work vehicle parked at home goes to the vehicle tool.",
  audience: "owner",
  card: { group: "approvals", button: "Answer about your work", text: "Told your home office, daycare or clients break the residential-use rule? Ask what exactly is prohibited and propose limits." },
  steps: [
    { title: "Ask what exactly is prohibited", text: "Residential-use rules are usually about visitors, deliveries, vehicles, signs or noise, not about working. The letter asks which of these is the problem." },
    { title: "Ask how others are treated", text: "Many owners work from home. It asks how the provision has been applied to them and for the complaint, if there was one." },
    { title: "Propose limits", text: "Hours, number of visits, parking. The letter asks for no fine meanwhile. It cites no law." },
  ],
  recipient: "Board and manager emails",
  fields: [
    { key: "activity", kind: "text", label: "What you do (e.g. the in-home daycare I run)", about: "the work or business the person does at home, as a short noun phrase starting with the or my", required: true, ask: "What work or business is it?" },
    { key: "told", kind: "text", label: "What you were told (optional)", about: "what the association told the person about it, if said" },
    { key: "offer", kind: "text", label: "What you propose (optional)", about: "limits the person offers so the activity can continue, if said" },
    ...SIGN,
  ],
  subject: "Request: the rule applied to my work at home",
  letter: (a) => homeBusinessLetter({ ...a }),
};
