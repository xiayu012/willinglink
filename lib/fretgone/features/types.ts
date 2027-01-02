import { humanDates } from "@/workers/gmail/dates.mjs";
import { withWashingtonScope } from "@/workers/gmail/washington-scope.mjs";
import { ASK_OWNER, askOwnerLetter, PAID_LINE, COLLECTOR_LINE, EVIDENCE_LINE, ASKED_LINE, APPROVED_LINE, REACHED_LINE, CLOSING_LINE, withPara, RENTER_LINE, renterMayAskItself, withPaidLine, withRenterLine } from "@/workers/gmail/situations.mjs";

// 一个功能一份“说明书”（2026-12-18 jimmy：以后功能越来越多，不能到处写死；加功能要能自动带上）。
// 说明书是功能的唯一出处：功能清单、给 AI 看的目录、导购问什么、聊天助手怎么填、首页卡片、功能页上的填写表单和信，全部从它生成。
// 加一个新功能 = 在 defs/ 里加一个文件，并在 defs/index.ts 里加一行；漏了那一行，registry.test.ts 会报错。
// 说明书里的内容会进浏览器（功能页要用它画表单、生成信），所以只放能公开的东西，写信函数必须是不碰服务器的纯函数。

export type Answers = Record<string, string | boolean | string[]>;
export type Choice = { id: string; label: string };

type Base = {
  key: string;
  /** 功能页上给用户看的文字 */
  label: string;
  /** 给 AI 看的解释：这一栏要的是什么 */
  about: string;
  /** 没有它信就写不成：导购会专门问 */
  required?: boolean;
  /** 必填只在某些答案下成立时用它（2026-12-23 印第安纳帖：该州没有按户数交权的法，移交信却卡在问户数上写不出来）。 */
  requiredWhen?: (a: Answers) => boolean;
  /** 必填缺失时问用户的那一句（问他自己的情况，不问该我们做的事） */
  ask?: string;  /** 页面上的文字随答案变时用它（例如不同的州说法不同）；不写就用 label。 */
  labelFor?: (a: Answers) => string;
  /** 只在某些情况下才出现在页面上（例如只有某个州才问“是不是公寓”）。不写就一直出现。 */
  when?: (a: Answers) => boolean;
  /** 法院表格上要的一项：没说过就在表上留空，并告诉用户。 */
  court?: boolean;
  /** 少数人才用得上的栏位：页面上收进一个折叠的“更多”，AI 照常能填，填了就自动展开。栏位多起来时用它，别让人一进来就看到一墙空格（2026-12-19 报修有二十栏）。 */
  more?: boolean;
  /** 信里会加引号、说成对方原话的栏：AI 代填时，只收用户自己打了引号的那几个字；转述不算（2026-12-22 转述被写成“Your words were”）。 */
  quoted?: boolean;
  /** 用户自己讲的经过：点“开始”时 AI 还没填，就由代码把他说过的话原样放进来，不让他再讲一遍（2026-12-23 骚扰帖：事情全说了，点开始却说写不了、再问日期）。 */
  story?: boolean;
};
export type FeatureField =
  /** 文字。exact：名字、金额、地址这类必须是用户原话里出现过的，AI 不许转述或猜；long：多行 */
  | (Base & { kind: "text"; exact?: boolean; long?: boolean })
  /** 单选 */
  | (Base & { kind: "choice"; options: Choice[] })
  /** 多选 */
  | (Base & { kind: "choices"; options: Choice[] })
  /** 勾选：用户明说了才算 */
  | (Base & { kind: "check" })
  /** 房子所在的州。写了 required 的话，页面先只让选州，选了才出现后面的内容和信（各州的信不一样）。 */
  | (Base & { kind: "state"; states: readonly string[]; /** 不必填（聊天里不专门问），但页面仍然要先选州才往下走。 */ gate?: boolean });

/** 功能分组（原来首页卡片的四栏；卡片 2027-01-02 撤掉了）。 */
export type CardGroup = "money" | "repairs" | "board" | "approvals";

export type Step = { title: string; text: string; /** 这一步要打开的官方页面。 */ href?: string };

/** 一张要替用户填好的法院官方表格：file 在 public/forms 里，values 是“格子名 → 内容”，true 是打勾。 */
export type CourtForm = { file: string; name: string; title: string; values: Record<string, string | boolean>; todo?: string; attach?: string; /** 还空着的格子，涂黄（workers/gmail/form-marks.mjs）。 */ open?: string[]; /** 还空着哪几样（brain/hands/fact-names.ts），列在表旁边。 */ left?: string[]; /** 网页上能接着填的那一页，和已经知道的。 */ page?: { id: string; values: Record<string, unknown> } };

export type FeatureManifest = {
  /** 稳定编号：链接、埋点、导购都用它。小写字母和连字符。 */
  id: string;
  title: string;
  /** 一两句话：什么情况下用、这封信要什么。AI 靠它挑功能，首页卡片也用它。 */
  what: string;
  /** 需要这个功能的人会对导购说的一句话。自动试穿（scripts/fit-check.mjs）拿它走一遍：导购挑不挑得到、页面开不开、聊出来的每一项填没填上。 */
  example?: string;
  /** 这个功能只在这些州帮得上忙（页面只对这些州给信或走流程）。导购知道后，用户在别的州就改挑别的功能。不写就是各州都行。 */
  states?: readonly string[];
  /** 只给 AI 看的一句：什么时候该挑这个功能、什么时候别挑（容易和别的功能混的才写）。不显示给用户。 */
  pickNote?: string;
  /** 先不让网站 AI 看见（它的说明文字还没经 jimmy 点头）；首页卡片和功能页照常。 */
  hidden?: boolean;
  /** 在给 AI 看的目录里的先后（小的在前）。不写就排在写了的后面。 */
  order?: number;
  /** 给谁用 */
  audience: "owner" | "board" | "both";
  /** 首页卡片：放哪一组、按钮上的字；text 是卡片上给人看的那段话，不写就用 what。 */
  card: { group: CardGroup; button: string; text?: string };
  /** 功能页顶上的两三步说明；各州说法不一样时写成函数。 */
  steps: Step[] | ((a: Answers) => Step[]);
  /** 经过和诉求由 AI 写、法条和期限由代码写的信（2026-12-22 jimmy：AI 和死代码没配合好）：填之前给 AI 看整封信的样子，写完让它通读，不通顺自己改。先在一封信上试。
   *  一份说明书写好几种信的，给出要看哪一种的选项（例如 { issue: "stay" }）。 */
  ownWords?: boolean | Answers;
  /** 这封信的法条已经查遍 56 个辖区（law-sweeps.mjs），没写就是没有：不再临时现查一句别的补上去。 */
  lawSwept?: boolean;
  /** 同一件事可以请邻居联署：返回联名信要向董事会提的几条，页面和聊天里信的下面就出一个按钮，走现成的联名信流程 [FG-SM]。空列表就不出。 */
  joint?: (a: Answers) => string[];
  /** 信寄给谁：功能页上收件人邮箱那一栏的提示文字 */
  recipient: string;
  /** 收件人由我们定的功能（例如举报给哪个州的部门）：用户没自己填地址时用它。 */
  sendTo?: (a: Answers) => string;
  /** 对方不收邮件（只收网上表格或电话）时返回 false：页面不给发信按钮，由功能自己的区块说明怎么交。 */
  mailable?: (a: Answers) => boolean;
  fields: FeatureField[];
  /** 邮件标题。ref 是这次打开页面的随机编号（要在标题里带追踪编号的功能用），聊天里生成信时是空的。 */
  subject: string | ((a: Answers, ref: string) => string);
  /** 页面一打开就有的答案（例如默认勾上的选项）。 */
  defaults?: Answers;
  /** 抄送地址（要我们跟进的功能抄送给我们）。 */
  cc?: string;
  /** 打开邮箱的按钮下面要不要带“没回音我们来跟进”那一项，默认要。 */
  /** 也可以按答案决定："group" = 邻居回复全部由我们计数。 */
  /** "remind"：收信的是小区以外的人，信里不带我们；业主寄出后另告诉我们一声，到期给他第二封。 */
  watch?: boolean | "remind" | ((a: Answers) => boolean | "group" | "remind");
  /** 收件人上面的一行提示，随答案算出来（例如“涨了 30%”）；没有就返回 null。 */
  note?: (a: Answers) => string | null;
  /** 信里的编号清单不是在向对方提问（给法院的陈述、董事会定的规矩、查账答复里我们答应给的东西）：网站 AI 另想到的问题不接进去。 */
  noAsks?: boolean;
  /** 信里已经问过的事：网站 AI 换个说法又提的同一问不再接进去（2026-12-23，10lyef3：批准还算不算数问了两遍，标准也要了两遍）。 */
  covers?: (a: Answers) => RegExp[];
  /** 同一件事还要寄给另一方的第二封信（例：欠费被转给律所，除了给董事会，还要在 30 天内要律所核实）。聊天里紧跟在第一封后面出。 */
  second?: (a: Answers) => { title: string; recipient: string; subject: string; body: string; /** 不用催回音的（例如只是告知），或收信的是小区以外的人（修理工等）写 false：不抄送我们、不出跟进信。 */ watch?: boolean } | null;
  /** 这封信必须寄纸质件：页面给“自己寄”和“我们代寄”两个选项。 */
  paper?: boolean | ((a: Answers) => boolean);
  /** 挂号信以外还要怎么寄的一句话（例如法条要求加寄一份平信）；没有就返回 null。 */
  paperExtra?: (a: Answers) => string | null;
  /** 信下面另挂的一块（照片证据、盯期限、举报递交这类），页面按这个字段挂，不按功能编号认。"office-call" 页面上不画东西：到期由 AI 代打电话的功能，信要由代码起（标题带案号、正文带办公电话）。 */
  block?: "owner-seats" | "evidence" | "harassment-evidence" | "assessment" | "lien-deadline" | "public-records-date" | "hazard-filing" | "presuit-deadline" | "office-call";
  /** 能替用户直接填好的法院表格；这个州没有就返回空列表。 */
  forms?: (a: Answers) => CourtForm[];
  /** 要去法院（或检察官办公室）递交的功能：页面给“查我的法院”，当场查那个地方怎么递交。 */
  courtTrip?: boolean;
  /** 查法院时查哪一种申请；不写就是防骚扰的禁止令。 */
  courtKind?: "urgent-stop";
  /** 表填好之后去哪递交（today 是 YYYY-MM-DD）。 */
  filing?: (a: Answers, today: string) => { href: string; title: string; text: string } | null;
  /** 由填好的内容生成信。没填的内容整句省掉，信里不留方括号。 */
  letter: (a: Answers) => string;
};

/** 信下面挂不挂递交、表格、盯期限这类块（app/guide-letters.tsx）。挂的功能，网页点“开始”照旧由代码起草稿，不然这些块没地方出来。
 *  联署（joint）不算：有 39 个功能挂它，算进来等于大半模板信又回来；联署走签名链接那个轮子，信照旧由 AI 写（2026-12-25 电脑串定）。 */
export const hasBlocks = (m: Pick<FeatureManifest, "block" | "forms" | "courtTrip">) => Boolean(m.block || m.forms || m.courtTrip);

const text = (a: Answers, k: string) => (typeof a[k] === "string" ? (a[k] as string) : "");
/** 写信函数常用：取出文字答案。 */
export const texts = (a: Answers, ...keys: string[]) => Object.fromEntries(keys.map((k) => [k, text(a, k)])) as Record<string, string>;

/** 落款三项：几乎每封信都要，放在一起免得各写各的、名字还对不上。 */
export const SIGN: FeatureField[] = [
  { key: "hoaName", kind: "text", exact: true, label: "HOA name", about: "name of the HOA or association" },
  { key: "name", kind: "text", exact: true, label: "Your name", about: "the sender's name" },
  { key: "home", kind: "text", exact: true, label: "Your address or unit", about: "the sender's street address or unit" },
];

/** 填法院表格时，用户还没说过的项（留空并告诉他）。 */
export const blanksOf = (m: FeatureManifest, a: Answers) => m.fields.filter((f) => f.court && (!f.when || f.when(a)) && (a[f.key] === undefined || a[f.key] === "" || a[f.key] === false)).map((f) => f.labelFor?.(a) ?? f.label);

/** 写信函数常用：取出多选答案（没选就是空列表）。 */
export const lists = (a: Answers, ...keys: string[]) => Object.fromEntries(keys.map((k) => [k, Array.isArray(a[k]) ? (a[k] as string[]) : []])) as Record<string, string[]>;
/** 写信函数常用：取出勾选答案。 */
export const checks = (a: Answers, ...keys: string[]) => Object.fromEntries(keys.map((k) => [k, a[k] === true])) as Record<string, boolean>;
/** 把写信模块里“编号 → 文字”的选项表变成选项列表（选项文字只写在写信模块一处）。 */
export const choicesOf = (map: Record<string, string>): Choice[] => Object.entries(map).map(([id, label]) => ({ id, label }));

/** 页面是专门写的功能（流程特殊，不是“填几项出一封信”）：只登记进名单。给 AI 的目录、谁能用、什么时候挑它都从这里来；
 *  它的页面、首页卡片和给 AI 的栏位表还是手写的（open/form-chat.ts、open/guide.ts、app/feature-panels.tsx），以后能改成说明书的再改。 */
export type ListedFeature = {
  id: string;
  title: string;
  what: string;
  /** 需要这个功能的人会对导购说的一句话。自动试穿（scripts/fit-check.mjs）拿它走一遍：导购挑不挑得到、页面开不开、聊出来的每一项填没填上。 */
  example?: string;
  /** 这个功能只在这些州帮得上忙（页面只对这些州给信或走流程）。导购知道后，用户在别的州就改挑别的功能。不写就是各州都行。 */
  states?: readonly string[];
  /** 打开它的链接：首页弹层写 /#xxx-preview，独立页面写 /路径 */
  href: string;
  /** 页面上给人看的几步。网站 AI 读功能时（guide-flows.ts）看到的也是这一份，不另写一套。 */
  steps?: Step[];
  pickNote?: string;
  /** 不再由搜索框导购提供（2026-12-18 jimmy：自由写信要撤掉、由导购替代）。页面和聊天里的老用法暂时还在，等换掉后整个删除。 */
  hidden?: boolean;
  audience: "owner" | "board" | "both";
  /** 在给 AI 看的目录里的先后（小的在前；说明书功能排在它们后面）。 */
  order: number;
};

/** 说了自己是租客、而这件事只有业主能向协会开口（situations.mjs 的 ASK_OWNER）。 */
export const asksOwner = (id: string, a: Answers) => a.renter === true && Object.hasOwn(ASK_OWNER, id) && !renterMayAskItself(id, a);

const renterSigns = (id: string, a: Answers) => a.renter === true && (RENTER_LINE.has(id) || renterMayAskItself(id, a));

/** 他话里认出的处境，统一补进相关的信（situations.mjs）。 */
function withSaid(id: string, a: Answers, body: string) {
  if (renterSigns(id, a)) body = withRenterLine(body);
  if (typeof a.paidSaid === "string" && a.paidSaid && PAID_LINE.has(id)) body = withPaidLine(body, a.paidSaid);
  if (typeof a.closingSaid === "string" && a.closingSaid && CLOSING_LINE.ids.has(id)) body = withPara(body, CLOSING_LINE.text(a.closingSaid), CLOSING_LINE.dup);
  if (typeof a.reachedSaid === "string" && a.reachedSaid && REACHED_LINE.ids.has(id)) body = withPara(body, REACHED_LINE.text(a.reachedSaid), REACHED_LINE.dup);
  if (typeof a.approvalSaid === "string" && a.approvalSaid && APPROVED_LINE.ids.has(id)) body = withPara(body, APPROVED_LINE.text(a.approvalSaid), APPROVED_LINE.dup);
  if (typeof a.askedSaid === "string" && a.askedSaid && ASKED_LINE.ids.has(id)) body = withPara(body, ASKED_LINE.text(a.askedSaid), ASKED_LINE.dup);
  if (typeof a.evidenceSaid === "string" && a.evidenceSaid && EVIDENCE_LINE.ids.has(id)) body = withPara(body, EVIDENCE_LINE.text(a.evidenceSaid), EVIDENCE_LINE.dup);
  if (typeof a.collectorSaid === "string" && a.collectorSaid && COLLECTOR_LINE.ids.has(id)) body = withPara(body, COLLECTOR_LINE.text(a.collectorSaid), COLLECTOR_LINE.dup);
  return body;
}

/** 信里的日期一律写成人话。写信函数各写各的，三十来个功能曾经写成 2027-01-02（2026-12-19），所以在名单这一处统一换。 */
/** 华盛顿州只引新法的信，在同一处补上这部法管哪些小区（2026-12-23，washington-scope.mjs）。 */
export const withPlainDates = (m: FeatureManifest): FeatureManifest => ({
  ...m,
  letter: (a) => (asksOwner(m.id, a) ? askOwnerLetter(m.id as keyof typeof ASK_OWNER, a as { name?: string; home?: string }) : withSaid(m.id, a, withWashingtonScope(humanDates(m.letter(a))))),
  // 租客的这封是写给业主的：标题和提示跟着换，免得照“发给董事会”的说明寄错人。
  ...(Object.hasOwn(ASK_OWNER, m.id)
    ? {
        subject: (a: Answers, ref: string) => (asksOwner(m.id, a) ? "Something to take up with the association" : typeof m.subject === "string" ? m.subject : m.subject(a, ref)),
        ...(m.paper ? { paper: (a: Answers) => !asksOwner(m.id, a) && (typeof m.paper === "function" ? m.paper(a) : !!m.paper) } : {}),
        note: (a: Answers) => (asksOwner(m.id, a) ? "You rent, so this letter goes to the home's owner, not to the board." : (m.note?.(a) ?? null)),
      }
    : {}),
  ...(m.second ? { second: (a: Answers) => { const two = m.second?.(a); return two ? { ...two, body: withWashingtonScope(two.body) } : null; } } : {}),
});
