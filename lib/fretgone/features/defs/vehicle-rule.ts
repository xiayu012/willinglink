import { VEHICLE_KINDS, vehicleRuleLetter } from "@/workers/gmail/home-rules.mjs";
import { vehicleLaw, vehicleLawNote } from "@/workers/gmail/work-vehicle.mjs";
import { STATE } from "../common";
import { checks, choicesOf, SIGN, type FeatureManifest } from "../types";

// 车辆规则纠纷（2026-12-18，车轮先碾后做）：工作卡车、房车、船、拖车、不能开的车停在自己家。没有后台流程。
// 佛州独栋、犹他、明尼苏达不许协会禁普通工作车；亚利桑那、内华达、科罗拉多、新泽西、伊利诺伊和佛州公寓只护警车、消防、急救或公用事业的车（2026-12-23 查遍 56 个辖区，work-vehicle.mjs）。
// 用得上时，信里引那条法，请协会撤销，并请它一起告诉收到同样通知的邻居；别的州照旧只要规则原文、定义和对别人怎么执行。
export const vehicleRule: FeatureManifest = {
  id: "vehicle-rule",
  title: "The HOA objects to your truck, RV, boat or trailer",
  what: "The HOA says your work truck, commercial vehicle, RV, boat, trailer or a car that does not run cannot be parked at your home: ask in writing for the exact vehicle rule and its date, how it defines that type of vehicle, how it was applied to others, and whether screening, a time limit or a permit would let it stay. If nobody objected for years, the letter also asks the board to change the rule and to hold enforcement until that is decided. Some states do not let an association ban an ordinary work vehicle, or a police, fire or utility vehicle, at home; there the letter cites that law and asks for the objection to be withdrawn, for them and for neighbors who got the same notice.",
  example: "My HOA sent me a notice that my Ford F-250 with my company logo is a commercial vehicle and cannot be parked in my driveway. I am on call for my job and need it at home, and I could park it behind the side gate. I'm Marcus Hill, 48 Cedar Court, Cedar Ridge HOA.",
  pickNote: "When the dispute is about what kind of vehicle may be kept at the person's own home or driveway. A ban on parking on a public street, a towing charge, and the person's assigned space each have their own tool, and those come first when they fit.",
  audience: "owner",
  card: { group: "approvals", button: "Answer about your vehicle", text: "A work truck, RV, boat or trailer the HOA says cannot stay? Ask for the exact rule, how it defines your vehicle, and what would let it stay." },
  steps: [
    { title: "Ask how the rule defines it", text: "Rules about commercial or recreational vehicles often turn on weight, length or signage. The letter asks which test your vehicle is said to meet." },
    { title: "Ask how others are treated", text: "It asks for the rule's date and how it was applied to similar vehicles at other homes." },
    { title: "Offer a way to keep it", text: "Say where and when you would park it. The letter asks for no fine or tow until they answer. If your state protects this kind of vehicle, the letter cites that law and asks the board to withdraw." },
  ],
  recipient: "Board and manager emails",
  fields: [
    { key: "kind", kind: "choice", label: "What kind of vehicle?", about: "work if a work truck or commercial vehicle; rv if an RV or camper; boat if a boat or trailer; inoperable if a car that does not run or is unregistered; other otherwise", options: choicesOf(VEHICLE_KINDS as Record<string, string>) },
    { key: "vehicle", kind: "text", label: "The vehicle (e.g. a Ford F-250 with my company logo)", about: "the vehicle, short", required: true, ask: "What vehicle is it?" },
    { key: "where", kind: "text", label: "Where you park it (e.g. in my driveway)", about: "where the vehicle is parked, short, starting with in, on or at" },
    { key: "why", kind: "text", label: "Why you need it there (optional)", about: "why the person needs the vehicle at home, if said" },
    { key: "offer", kind: "text", label: "What you propose (optional)", about: "what the person offers so the vehicle can stay, if said" },
    { key: "tolerated", kind: "text", label: "Parked there for years without objection? Say how long (optional)", about: "only if the vehicle was parked there for a long time and the association did not object: how long and through whom, as a full sentence in the first person (I have parked it here for ten years, under two earlier management companies, and nobody objected)" },
    { ...STATE, required: false, ask: undefined, label: "Your state (optional; some states protect work or emergency vehicles)" },
    { key: "condo", kind: "check", label: "My home is a condominium.", about: "true if the home is a condominium or condo unit", when: (a) => typeof a.state === "string" && vehicleLaw(a.state) !== vehicleLaw(a.state, true) },
    ...SIGN,
  ],
  subject: "Request: the vehicle rule applied to me",
  letter: (a) => vehicleRuleLetter({ ...a, kind: typeof a.kind === "string" ? a.kind : "", ...checks(a, "condo") }),
  note: (a) => vehicleLawNote({ state: typeof a.state === "string" ? a.state : "", condo: a.condo === true, kind: typeof a.kind === "string" ? a.kind : "" }),
  lawSwept: true,
};
