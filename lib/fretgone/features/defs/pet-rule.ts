import { COMMON_USE_CONDO } from "@/workers/gmail/common-use.mjs";
import { PET_ISSUES, PET_LAW_CONDO, PET_RULE_WHEN, PET_WHOSE, petJointItems, petRuleLetter } from "@/workers/gmail/home-rules.mjs";
import { AMENDMENT_CONDO_ONLY } from "@/workers/gmail/amendment-recorded.mjs";
import { closingCompanyLetter } from "@/workers/gmail/pet-bought.mjs";
import { STATE } from "../common";
import { checks, choicesOf, SIGN, texts, type Answers, type FeatureManifest } from "../types";

// 宠物规则纠纷（2026-12-18，车轮先碾后做）。助理动物/情感支持动物走“让改动获批”里的合理便利。没有后台流程。
// 2026-12-22 加“让原有宠物留下”（r/HOA jzzbwp：章程写一户一宠，多年没人管，新物业来了突然要罚；jimmy：“第三点你说的东西我很同意，你直接动工施工”）：
// 原来的信只是问规矩，没有正式申请。现在选 stay 就出一封申请，请董事会书面同意原有宠物养到终老。经过和承诺由 AI 用本人说的话写，法条和期限由代码写。
// 可以只为自己家申请（own），也可以替全小区原有的宠物申请（all）。邻居联署用现成的联名信流程，不另做。
// 法条：加州、内华达、夏威夷公寓、俄勒冈公寓，只管后来才立或改的限制；纽约市的楼（养满三个月没去法院）和新泽西老年住宅（62 岁以上）不看规定何时立。
// 2026-12-22 用原帖线上实测：信里写了“以前没人反对”（帖子里会长一直不喜欢狗）和本人没答应的“用小区垃圾桶”，都是下面栏位说明举例带出来的，已改；截止日写成“申请当天”，不写日期：邮件自己有日期，写死了 AI 就叫人自己改。
// 别的州没有这样的条文，信里不写法条，也不说“多年不管就算放弃”。
// 2026-12-23 加“在哪里遛狗”（16skwok）：请董事会把人行道还给大家，换成牵绳、当场捡、谁不捡管谁。法条见 common-use.mjs。邻居怕出头，所以下面的联署按钮也接上。
// 2026-12-23 加“买房文件说能养，搬来才说禁养”（1dxv3mp）：原来同一个董事会收到两封要同样东西的信，没一封说“我是看了你们的文件才买的”。
// 另出一封给过户公司：它买房时查过登记簿，几天就能答“有没有登记过修改”。法条（修改要登记才生效）见 amendment-recorded.mjs。
const BOUGHT = (a: Answers) => a.issue === "bought";
const letterOf = (a: Answers) => petRuleLetter({ ...texts(a, "issue", "where", "whose", "ruleWhen", "pet", "since", "story", "others", "offer", "boughtWhen", "documents", "told", "state", "hoaName", "name", "home"), ...checks(a, "condo", "nyc", "senior") });

export const petRule: FeatureManifest = {
  id: "pet-rule",
  title: "A problem with the HOA's pet rules",
  what: "Bought a home whose documents allow pets, then told pets are banned: ask the board to show the recorded amendment or confirm the pet may stay, and ask the closing company what was on record. Also pets that already lived here when a limit is suddenly enforced: a formal request that the board let them stay for the rest of their lives, for one home or for every pet already in the community, which neighbors can sign too. Also a rule on where dogs may be walked: ask the board to reopen the sidewalks with a leash and pick-up rule for everyone, which neighbors can sign too. Also a breed, size or number limit, a barking, leash or waste complaint, an order to remove a pet, or a pet fee: ask in writing for the exact rule, when it was adopted and the evidence.",
  example: "Our HOA says my dog Biscuit, a 70 pound Labrador, is over the 50 pound weight limit and must go, but he has lived here since 2019 and I think the limit was added later. I will keep him leashed in all common areas. I'm Ana Reyes, 12 Elm Street, Oak Hollow HOA.",
  pickNote: "For an ordinary pet under the association's pet rules. When the animal is an assistance or emotional support animal needed because of a disability, use the approval tool with its accommodation option instead. A neighbor's pet bothering the person goes to the neighbor rules tool.",
  audience: "owner",
  card: { group: "approvals", button: "Answer about your pet", text: "Your papers said pets were allowed when you bought, and now they say no? Ask for the recorded change, and that your pet stays either way. Told your pet breaks a limit nobody enforced for years? Ask the board to let the pets already here stay for life, and let neighbors sign too. Not allowed to walk your dog on the sidewalk? Ask for one fair rule for everyone. Or ask for the exact rule, when it was adopted and the evidence behind a complaint." },
  steps: [
    { title: "If you bought because pets were allowed", text: "One letter asks the board for the recorded change or a written yes, and for an exception either way. A second goes to the company that closed your sale, which already searched the county records. Then let neighbors sign: a change like this belongs to all owners, including those who voted no." },
    { title: "Ask that they stay", text: "If your pets were already here, the letter asks the board for a written exception for the rest of their lives, decided at its next meeting. Otherwise it asks for the rule, its date and the evidence." },
    { title: "Say what you will do", text: "Leash, cleanup, registration: your own promises go in the letter. It asks for no fine or removal until the board decides." },
    { title: "Let neighbors sign", text: "Other homes in the same spot? The button under the letter lets them sign the same request, one per home." },
  ],
  ownWords: { issue: "stay" },
  lawSwept: true,
  joint: (a) => petJointItems(texts(a, "issue", "state", "where")),
  // 信里已经要了登记件、规定原文、票数和给买方的文件，网站 AI 不用再各问一遍。
  covers: (a) => (BOUGHT(a) ? [/\b(record(ed|ing)|amendment)\b/i, /\b(vote[sd]?|ballot|quorum)\b/i, /\b(seller|closing|title company|escrow|disclos\w*)\b/i, /\b(text|copy|wording) of the (pet )?(rule|ban)\b/i, /\bcan (my|the) (dog|cat|pet) stay\b/i] : []),
  second: (a) => (BOUGHT(a) ? { title: "To the company that closed your sale: what was on record", recipient: "Your title or closing company", subject: "Please check the pet rules on record for my home", watch: false, body: closingCompanyLetter(texts(a, "boughtWhen", "documents", "hoaName", "name", "home")) } : null),
  recipient: "Board and manager emails",
  fields: [
    { key: "issue", kind: "choice", label: "What do you need?", about: "bought if the documents they got when buying the home allow pets and they were told of a ban afterwards; stay if the pets already lived there and the person wants them to be allowed to stay (a formal request to the board; also when an old limit that nobody enforced is suddenly enforced, or they want existing pets grandfathered); limit if they only want to question a breed, size or number limit; complaint if a barking, leash or waste complaint against the person; remove if told to remove the pet and they first want the evidence; fee if a pet fee or registration demand; walk if the rule is about where dogs may be walked or go (sidewalks, grass, paths), even when complaints came with it", options: choicesOf(PET_ISSUES as Record<string, string>) },
    { key: "boughtWhen", kind: "text", label: "When you bought (e.g. closed in November 2026)", about: "when they bought, short, such as: closed last month", when: BOUGHT },
    { key: "documents", kind: "text", long: true, label: "What the documents you got before closing say about pets", about: "one full sentence on what the documents they were given before closing say about pets, and which document it is. Only what they said", when: BOUGHT },
    { key: "told", kind: "text", long: true, label: "What you were told afterwards, by whom", about: "what they were told about the ban after buying, by which role (the president, the manager, a neighbor), as first person full sentences with the vote count if they gave it. No names, no accusation that anyone hid it", when: BOUGHT },
    { key: "where", kind: "text", label: "Where dogs should be allowed (e.g. the sidewalks)", about: "the places where the person wants dogs to be allowed to walk, short, such as: the sidewalks", when: (a) => a.issue === "walk" },
    { key: "whose", kind: "choice", label: "Whose pets?", about: "own if the person asks for the pets in their own home; all if they ask for the pets of neighbors or of everyone in the community, for example when their own pet is within the limit", options: choicesOf(PET_WHOSE as Record<string, string>), when: (a) => a.issue === "stay" },
    { key: "ruleWhen", kind: "choice", label: "When was the limit made?", about: "newer if the limit was adopted or changed after the pets came; older if it was already in the documents and was just not enforced; leave it out if they did not say", options: choicesOf(PET_RULE_WHEN as Record<string, string>), when: (a) => ["stay", "limit", "remove"].includes(String(a.issue)) },
    { ...STATE, required: false, ask: undefined, about: "US state of the home, full name. A few states protect pets that came before a new limit, so ask for it when the limit was made or changed after the pets came, or when they do not know" },
    { key: "condo", kind: "check", label: "My home is in a condominium.", about: "true if the home is in a condominium", when: (a) => PET_LAW_CONDO.includes(String(a.state)) || (a.issue === "walk" && COMMON_USE_CONDO.includes(String(a.state))) || (BOUGHT(a) && (AMENDMENT_CONDO_ONLY.includes(String(a.state)) || ["Florida", "Georgia", "Illinois", "North Carolina", "Pennsylvania", "Virginia"].includes(String(a.state)))) },
    { key: "nyc", kind: "check", label: "My home is in New York City, in a building with three or more homes.", about: "true if the home is in New York City (Manhattan, Bronx, Brooklyn, Queens, Staten Island) in a building with three or more homes: a city law can help when the pet was kept openly for three months. If they are in New York State, find out whether it is the city", when: (a) => a.state === "New York" },
    { key: "senior", kind: "check", label: "I am 62 or older and live in housing for seniors.", about: "true only if the person said they are 62 or older and live in a community or building for seniors: New Jersey law then lets them keep a pet", when: (a) => a.state === "New Jersey" },
    { key: "pet", kind: "text", label: "The pets (e.g. Biscuit, a 70 pound Labrador, and two cats)", about: "the person's own pets: how many, name, kind, size, short. When the request is for everyone's pets, leave it out" },
    { key: "since", kind: "text", when: (a) => !BOUGHT(a), label: "Living here since (optional, e.g. 2019)", about: "since when the person's own pets have lived there, if said" },
    { key: "story", kind: "text", long: true, label: "What happened", when: (a) => !BOUGHT(a), about: "what happened, as a paragraph for the board: first person, full sentences, with the facts they gave that help the board say yes, such as how long the pets have lived there, that the limit was not enforced, and what notice came now. Whether other homes were fined goes only in the others field, not here too. Never write that nobody objected unless they said so: if they said a director disliked the pets, that sentence is false and the board knows it. Do not repeat the pets or the date from the other fields, nothing they did not say, no legal conclusion such as waiver, and no accusation against a director or the manager" },
    { key: "others", kind: "text", long: true, label: "How the limit was applied to others until now", when: (a) => !BOUGHT(a), about: "how the limit was applied to other homes until now, in one or two full sentences starting with something like As far as I know. Never name a neighbor, a unit, or a household that could be recognized: this letter must not report anyone" },
    { key: "offer", kind: "text", long: true, label: "What you will do (separate with semicolons)", about: "what the person said they will do so the pets can stay (leash, cleanup, registration, vaccination records), each one starting with a verb, separated by semicolons. Only what they said or agreed to, no further than they said it: every item is a promise they must keep, so do not add details such as where waste is thrown away; if they said nothing, leave it out and ask what they are willing to do" },
    ...SIGN,
  ],
  note: (a) => (a.issue === "stay" && !a.state ? "Choose your state: a few states have a law on pets that were already there, and then the letter says so." : null),
  subject: (a) => (BOUGHT(a) ? "Pets were allowed when I bought: please confirm mine may stay" : a.issue === "stay" ? "Request: let the pets already living here stay" : a.issue === "walk" ? "Request: one fair rule for walking dogs" : "Request: the pet rule applied to my household"),
  letter: letterOf,
};
