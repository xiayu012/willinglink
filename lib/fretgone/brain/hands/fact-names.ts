// 表上每一样事实叫什么：英文写进材料的空格里（[their name]），中英文都用在“还空着几处”那句（代码说，不靠 AI）。
// 网页、邮件、材料用同一份。这个文件不引别的东西，浏览器也装得下。
const NAMES: Record<string, [en: string, zh: string]> = {
  state: ["the state", "所在的州"], name: ["your name", "您的姓名"], home: ["your address or unit", "您的地址或单元号"], phone: ["your phone", "您的电话"], email: ["your email", "您的邮箱"],
  other: ["the other person's or company's name", "对方的姓名或名称"], otherAddress: ["the other side's address", "对方的地址"], relation: ["how you know them", "对方是您的什么人"],
  incidents: ["what happened, with dates", "发生了什么、哪天"], latest: ["the most recent time", "最近一次的经过"], latestWhen: ["the date of the most recent time", "最近一次是哪天"], fear: ["how it has affected you", "对您的影响"],
  asks: ["what the court should order", "要法院命令什么"], police: ["police reports", "报警记录"], witnesses: ["who saw it", "谁看见了"], proof: ["what you can show", "您手里的证据"], told: ["how you told them", "您怎么告诉对方的"],
  before: ["whether it happened before", "以前有没有发生过"], county: ["the county", "所在的县"], venue: ["why that county", "为什么在这个县递"], street: ["a mailing address for the court (street)", "收法院信件的地址（街道）"], city: ["the city of that address", "这个地址的城市"], zip: ["the ZIP of that address", "这个地址的邮编"],
  weapon: ["whether a weapon was used or threatened", "对方有没有用武器或拿武器威胁"], weaponHow: ["what weapon, and what they did with it", "什么武器、怎么用的"], harm: ["whether you were hurt", "您有没有受伤"], harmHow: ["how you were hurt", "怎么受的伤"], cameOut: ["whether the police came the last time", "最近一次警察来了没有"],
  guns: ["whether they have guns", "对方有没有枪"], gunsWhat: ["what guns", "什么枪"], yards: ["how many yards away they should stay", "要对方离开多少码"], warned: ["whether you told them you are going to court", "您有没有告诉对方要上法院"], warnedWhy: ["why you did not tell them", "为什么没告诉对方"],
  otherAge: ["the other person's age", "对方的年龄"], otherRace: ["the other person's race", "对方的种族"], otherGender: ["the other person's gender", "对方的性别"], others: ["family who need protection too", "还有哪些家人要保护"], othersWhy: ["why they need protection", "他们为什么要保护"], age: ["your age", "您的年龄"],
  now: ["protection right away, until the hearing", "开庭前就要保护"], violent: ["violence, a threat of it, or fear of it", "有暴力、威胁或害怕暴力"],
  hoaName: ["the association's name", "协会的名称"], records: ["the records you asked for", "您要的是哪些账目文件"], first_request_on: ["the date you first asked in writing", "第一次书面要求是哪天"], final_request_on: ["the date of your second request", "第二次要求是哪天"], final_due: ["the last day you gave them", "您给的最后期限"],
  act: ["what is about to be done, and where", "马上要做什么、在哪里"], facts: ["what happened so far, with dates", "到现在为止的经过、哪天"], next: ["when it happens next", "下一次什么时候动手"], reasons: ["the reason the board gives", "董事会给的理由"], asked: ["what you asked them, when, and what they answered", "您什么时候怎么要求过、对方怎么说"], wait: ["what a short wait would cost", "等几天会有什么损失"], expert: ["what an expert said", "专家怎么说"], rule: ["the rule or law you think covers it", "您认为适用的规定"], pauses: ["what to pause", "要暂停什么"], place: ["the place", "地点"], contractor: ["the contractor", "施工的公司"], contact: ["how to reach the other side", "对方的联系方式"],
  issues: ["what the association did", "协会做错了什么"], fix: ["what the association should do", "要协会怎么改正"], tried: ["what you already tried", "您已经试过什么"], discovered: ["when you found out", "您什么时候发现的"], orders: ["what the court should order", "要法院命令什么"],
  when: ["the date", "日期"], where: ["where it was parked", "车停在哪里"], company: ["the towing company", "拖车公司"], amount: ["the amount", "金额"], whose: ["whose vehicle it is", "是谁的车"], storage: ["where the car was stored", "车存在哪里"], companyAddress: ["the towing company's address", "拖车公司的地址"],
  noSign: ["there was no towing sign", "入口没有拖车告示"], noNotice: ["you got no violation notice before the tow", "拖车前没收到违停通知"], noAuth: ["you were not shown the authorization", "没给您看授权书"], nobodyThere: ["nobody from the association was there", "协会没有人在场"], notReleased: ["they would not release it while it was still there", "车还没拖走时要求放车被拒"],
  kind: ["what is being filed", "要递的是什么"], level: ["which office", "哪一级的部门"], office: ["the office it goes to", "交给哪个部门"], website: ["the office's page", "部门的网页"], happened: ["what happened, with dates", "发生了什么、哪天"], evidence: ["what you can show", "您手里的证据"], against: ["who it is about", "投诉的是谁"],
  why: ["why it is owed", "对方为什么欠您"], events: ["what happened, with dates", "发生了什么、哪天"], basis: ["the law or clause it rests on", "依据的法律或条款"], dispute: ["what the dispute is", "争的是什么"], want: ["what you want", "您想要什么"],
  // 同一个名字在某张表上意思不一样的。
  "urgent_stop.harm": ["why it cannot be undone", "为什么做了就没法恢复"], "urgent_stop.place": ["the county", "所在的县"], "agency_complaint.asked": ["what the office should do", "要这个部门做什么"], "agency_complaint.place": ["the address the problem is at", "出问题的地址"],
  "protection_order.other": ["the other person's name", "对方的姓名"], "protection_order.told": ["what you did to make it stop", "您做过什么让对方停下"], "meeting_order.other": ["the association's name", "协会的名称"], "small_claims.asked": ["how and when you asked to be paid", "您什么时候怎么要过钱"], "adr_request.other": ["who it goes to", "写给谁"],
  "tow_report.when": ["the day it was towed", "哪天拖的"], "tow_card_dispute.when": ["the day it was towed", "哪天拖的"], "tow_court.when": ["the day it was towed", "哪天拖的"], "tow_letter.when": ["the day it was towed", "哪天拖的"],
  delivered: ["the day the request reached the board", "要求送到董事会是哪天"], signed: ["how many homes signed", "有几户签了名"], homes: ["how many homes there are", "一共几户"], items: ["what the meeting is for", "开会要议什么"],
};

/** 这张表上有自己叫法的，名字前带上表名。 */
export const keyOn = (form: string, key: string) => (`${form}.${key.replace("*", "")}` in NAMES ? `${form}.${key}` : key);
export const bareKey = (key: string) => key.slice(key.indexOf(".") + 1);
/** 一处空着的地方。带 * 的：这一项写了，里头有一小处用方括号空着。 */
export function blankName(key: string, zh: boolean): string {
  const inside = key.endsWith("*"), [en, cn] = NAMES[key.replace("*", "")] ?? [bareKey(key).replace("*", ""), bareKey(key).replace("*", "")];
  return inside ? (zh ? `“${cn}”里方括号的地方` : `the bracketed spot in "${en}"`) : zh ? cn : en;
}
export const blankNames = (keys: string[], zh: boolean) => keys.map((k) => blankName(k, zh)).join(zh ? "；" : "; ");

// 排版时先用不带空格的记号占位，排好再换成方括号里的名字。
export const token = (key: string) => `[~${key}~]`;
export const TOKEN = /\[~(\w+)~\]/g;
export const named = (text: string, form = "") => text.replace(TOKEN, (_, key: string) => `[${blankName(keyOn(form, key), false)}]`);

const FORM_NAMES: Record<string, [en: string, zh: string]> = {
  protection_order: ["your statement for the court's protection order", "申请禁止令的事实陈述"], records_small_claims: ["your small claims forms", "小额诉讼的表"], urgent_stop: ["your papers asking a court to stop it", "请法院紧急叫停的材料"],
  binding_order: ["your request to the state agency", "请州政府部门下令的材料"], injunctive_relief: ["your papers asking a court to order the association", "请法院命令协会的材料"],
  tow_report: ["your report of the tow", "拖车的报案材料"], tow_card_dispute: ["your card dispute", "刷卡争议的材料"], tow_court: ["your tow papers for the court", "拖车的法院材料"], tow_letter: ["the letter about the tow", "关于拖车的信"],
  court_window: ["where to file", "去哪里递"], agency_complaint: ["your complaint to the office", "给政府部门的投诉"], small_claims: ["your small claims papers", "小额诉讼的材料"], court_claim: ["your statement to the court", "给法院的陈述"],
  adr_request: ["the letter asking for mediation", "要求调解的信"], meeting_order: ["your application for a court-ordered meeting", "请法院下令开会的申请"],
};
const formName = (form: string, zh: boolean) => FORM_NAMES[form]?.[zh ? 1 : 0] ?? (zh ? "材料" : "your papers");
/** 签名、日期、宣誓：从来不替他填，每次都说。 */
const YOURS = { en: "Signing, dating and swearing to it are yours to do.", zh: "签名、日期和宣誓的地方由您自己来，我们不填。" };
/** 替他勾了什么。没说过要法院命令什么的，照常见的勾，也说。 */
const tickedLine = (keys: string[], zh: boolean) => {
  const said = keys.filter((k) => k !== "asks");
  return [
    keys.includes("asks") ? (zh ? "您没说要法院命令什么，我们先写了不得联系您、不得靠近您和您家，不对就改。" : "You did not say what the court should order, so we put no contact, and staying away from you and your home. Change it if that is wrong.") : "",
    said.length ? (zh ? `我们按您说的勾了：${blankNames(said, true)}，不对就改。` : `From what you said, we ticked: ${blankNames(said, false)}. Change it if that is wrong.`) : "",
  ].filter(Boolean).join(zh ? "" : " ");
};
const opened = (left: string[], how: string, zh: boolean) => (zh ? `还没填完：空着 ${left.length} 处（${blankNames(left, true)}），${how}。告诉我，我替您补上。` : `It is not finished: ${left.length} ${left.length === 1 ? "blank is" : "blanks are"} left (${blankNames(left, false)}), ${how}. Tell me any of them and I add it.`);

/** 官方表格旁边由代码说的那句：写了什么、空着几处、哪几处。从来不说“填好了”。names 是表名。 */
export function filledLine(names: string, left: string[], ticked: string[], zh: boolean, mail: boolean): string {
  const at = zh ? (mail ? "在这封邮件的附件里" : "就在下面") : mail ? "attached to this email" : "right below";
  return [
    zh ? `您说过的内容已经写进法院的表（${names}），${at}。` : `What you told us is written into your court forms (${names}); they are ${at}.`,
    left.length ? opened(left, zh ? "表上涂黄的就是" : "marked yellow on the forms", zh) : zh ? "请逐格核对，再自己递交。" : "Check every box, then file them yourself.",
    tickedLine(ticked, zh), YOURS[zh ? "zh" : "en"],
  ].filter(Boolean).join(zh ? "" : " ");
}
/** 文字材料的那句。信那两种放在信框里，空处由信框自己数、自己填，这里只说一声。 */
export function paperLine(form: string, left: string[], ticked: string[], zh: boolean, letter: boolean): string {
  const name = formName(form, zh), title = name[0].toUpperCase() + name.slice(1);
  if (letter) return zh ? `${name}写在下面的信框里，您说过的都写进去了。${left.length ? "方括号里的还空着，补上再寄。" : ""}` : `${title} is in the letter box below, with what you told us.${left.length ? " Anything in [brackets] is still blank; fill it in before you send it." : ""}`;
  if (form === "court_window") return "";
  return [
    zh ? `${name}写在下面。` : `${title}: written out below.`,
    left.length ? opened(left, zh ? "用方括号标出" : "in [brackets]", zh) : zh ? "请逐句核对，再自己递交。" : "Check every line, then file it yourself.",
    tickedLine(ticked, zh), YOURS[zh ? "zh" : "en"],
  ].filter(Boolean).join(zh ? "" : " ");
}
