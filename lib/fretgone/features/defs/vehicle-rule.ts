import { VEHICLE_KINDS, vehicleRuleLetter } from "@/workers/gmail/home-rules.mjs";
import { choicesOf, SIGN, type FeatureManifest } from "../types";

// 车辆规则纠纷（2026-12-18，车轮先碾后做）：工作卡车、房车、船、拖车、不能开的车停在自己家。没有后台流程，不引法条。
export const vehicleRule: FeatureManifest = {
  id: "vehicle-rule",
  title: "The HOA objects to your truck, RV, boat or trailer",
  what: "The HOA says your work truck, commercial vehicle, RV, boat, trailer or a car that does not run cannot be parked at your home: ask in writing for the exact vehicle rule and its date, how it defines that type of vehicle, how it was applied to others, and whether screening, a time limit or a permit would let it stay.",
  example: "My HOA sent me a notice that my Ford F-250 with my company logo is a commercial vehicle and cannot be parked in my driveway. I am on call for my job and need it at home, and I could park it behind the side gate. I'm Marcus Hill, 48 Cedar Court, Cedar Ridge HOA.",
  pickNote: "When the dispute is about what kind of vehicle may be kept at the person's own home or driveway. A ban on parking on a public street, a towing charge, and the person's assigned space each have their own tool, and those come first when they fit.",
  audience: "owner",
  card: { group: "approvals", button: "Answer about your vehicle", text: "A work truck, RV, boat or trailer the HOA says cannot stay? Ask for the exact rule, how it defines your vehicle, and what would let it stay." },
  steps: [
    { title: "Ask how the rule defines it", text: "Rules about commercial or recreational vehicles often turn on weight, length or signage. The letter asks which test your vehicle is said to meet." },
    { title: "Ask how others are treated", text: "It asks for the rule's date and how it was applied to similar vehicles at other homes." },
    { title: "Offer a way to keep it", text: "Say where and when you would park it. The letter asks for no fine or tow until they answer. It cites no law." },
  ],
  recipient: "Board and manager emails",
  fields: [
    { key: "kind", kind: "choice", label: "What kind of vehicle?", about: "work if a work truck or commercial vehicle; rv if an RV or camper; boat if a boat or trailer; inoperable if a car that does not run or is unregistered; other otherwise", options: choicesOf(VEHICLE_KINDS as Record<string, string>) },
    { key: "vehicle", kind: "text", label: "The vehicle (e.g. a Ford F-250 with my company logo)", about: "the vehicle, short", required: true, ask: "What vehicle is it?" },
    { key: "where", kind: "text", label: "Where you park it (e.g. in my driveway)", about: "where the vehicle is parked, short, starting with in, on or at" },
    { key: "why", kind: "text", label: "Why you need it there (optional)", about: "why the person needs the vehicle at home, if said" },
    { key: "offer", kind: "text", label: "What you propose (optional)", about: "what the person offers so the vehicle can stay, if said" },
    ...SIGN,
  ],
  subject: "Request: the vehicle rule applied to me",
  letter: (a) => vehicleRuleLetter({ ...a, kind: typeof a.kind === "string" ? a.kind : "" }),
};
