import type { Card } from "./card";

// 路：轮子的先后和岔口（2026-12-24）。先接三个“要发到每一户”的岔口（forks.ts），全用现成的轮子，不造新的。
// 一步做完走 done，对方或邻居不理走 ignored；null 是这条路到头了。缺口照实写在 gap 里，不假装接上了。
// 只是数据和查法：网站现在不用它，AI 也看不到它。轮子是 workers/gmail/ 里的模块名，paths.test.ts 对着仓库查。

export type Outcome = "done" | "ignored";
export type Step = {
  id: string;
  /** 这一步做什么 */
  does: string;
  wheels: readonly string[];
  /** 现在从哪个功能用得到 */
  features: readonly string[];
  done: string | null;
  ignored: string | null;
  /** 现成轮子做不到的部分 */
  gap?: string;
};
export type Path = {
  /** forks.ts 里的岔口 */
  fork: string;
  /** 从哪一步起（看卡） */
  start: (c: Card) => string;
  steps: readonly Step[];
};

/** 看得见摸得着的事（违规、维修、外观、噪音、停车）：动笔前先拍照（读帖人记的第一步里这一下很多）。 */
const SEEN: readonly Card["matter"][] = ["rules_fines_or_selective_enforcement", "repair_or_maintenance_responsibility", "architectural_fence_landscape", "noise_or_neighbor_conduct", "parking_or_towing"];
const photos = (next: string): Step => ({ id: "take-photos", does: "先拍带日期的现场照片，附在信上", wheels: ["photo-log-mail"], features: ["photo-log"], done: next, ignored: next, gap: "照片存得下带时间的记录；噪音和气味照片证明不了" });
const court: Step = { id: "court", does: "要记录的走法院强制交出；其他事内部程序和调解都不成后请法院下命令", wheels: ["court-records"], features: ["court-records", "injunctive-relief"], done: null, ignored: null, gap: "只接了记录和禁令两样，留置、起诉应对不在这条路上" };

export const PATHS: readonly Path[] = [
  {
    fork: "ask-the-board",
    start: (c) => (SEEN.includes(c.matter) ? "take-photos" : c.stage === "asked_no_answer" || c.stage === "refused" ? "chase" : "ask-in-writing"),
    steps: [
      photos("ask-in-writing"),
      { id: "ask-in-writing", does: "书面问清依据哪一条，要书面答复和相关记录", wheels: ["written-answer", "received-records"], features: ["written-answer", "records"], done: "answer-what-they-sent", ignored: "chase" },
      { id: "answer-what-they-sent", does: "读对方回的文件，对不上的逐条写第二封", wheels: ["received-records", "read-document"], features: ["records"], done: null, ignored: "chase" },
      { id: "chase", does: "到期没回：第二封，写明期限和后果", wheels: ["escalation", "written-answer"], features: ["written-answer"], done: null, ignored: "outside" },
      { id: "outside", does: "董事会内部程序或州机构", wheels: ["state-office"], features: ["idr", "adr"], done: null, ignored: "court" },
      court,
    ],
  },
  {
    // 对方下通知、称违规或说归你管，起点是“凭什么”（第二批，52 帖）。
    fork: "show-me-the-rule",
    // 已经问过、没回或被拒：不再从头要一遍。
    start: (c) => (SEEN.includes(c.matter) ? "take-photos" : c.stage === "asked_no_answer" || c.stage === "refused" ? "chase" : "ask-for-the-rule"),
    steps: [
      photos("ask-for-the-rule"),
      { id: "ask-for-the-rule", does: "要条款原文和通过记录、核通知和日期、指出程序错误要求重来，不先申请或认账", wheels: ["violation-response", "fine-dispute", "account-dispute"], features: ["violation-response", "fine-dispute", "account-dispute"], done: "answer-what-they-sent", ignored: "chase" },
      { id: "answer-what-they-sent", does: "读对方回的文件，对不上的日期、金额、条款逐条写第二封", wheels: ["received-records", "read-document"], features: ["records"], done: null, ignored: "chase", gap: "罚款、违规这两类信发出后，对方回的文件还要本人自己交回来读" },
      { id: "chase", does: "到期没回：第二封，写明期限和后果", wheels: ["escalation", "written-answer"], features: ["written-answer"], done: null, ignored: "outside" },
      { id: "outside", does: "董事会内部程序或州机构", wheels: ["state-office"], features: ["idr", "adr"], done: null, ignored: "court", gap: "小额法庭没有接到这条路上" },
      court,
    ],
  },
  {
    // 信发了，对方不回、不办或说不清（path_need 第 1、14 类，没有下一步的那两类）。
    fork: "they-did-not-answer",
    start: (c) => (c.state === "CA" || c.state === "DE" ? "internal-resolution" : "written-again"),
    steps: [
      { id: "written-again", does: "书面要求董事会答复、指出依据的条款、限期，挂号寄", wheels: ["written-answer"], features: ["written-answer"], done: null, ignored: "outside", gap: "查登记找能签收的董事或注册代理人没有轮子；人找不到、不住本单元时也靠这一步" },
      { id: "internal-resolution", does: "要求内部争议解决（董事当面谈）", wheels: ["written-answer"], features: ["idr"], done: null, ignored: "outside" },
      { id: "outside", does: "调解；州里有管协会的部门就向它投诉", wheels: ["state-office"], features: ["adr"], done: null, ignored: "court", gap: "州机构没有逐州接上" },
      court,
    ],
  },
  {
    fork: "put-it-to-every-home",
    start: () => "ask-every-home",
    steps: [
      { id: "ask-every-home", does: "两三个方案和每户要出的钱、后果发到每一户，按户表态，没回的自动催", wheels: ["owner-survey", "every-home-link"], features: ["ask-owners"], done: "take-back", ignored: "take-back" },
      { id: "take-back", does: "按户结果（连没回的户数）带回董事会", wheels: ["owner-survey"], features: ["ask-owners"], done: null, ignored: "call-meeting" },
      { id: "call-meeting", does: "董事会不接：联名够数，要求开业主大会表决", wheels: ["special-meeting"], features: ["petition"], done: null, ignored: null, gap: "开会要求也被不理之后，州机构或法院那一步没有接" },
    ],
  },
  {
    fork: "others-have-it-too",
    // 对方不止一个、各说是别人的事：先让各方逐项认领。
    start: (c) => (c.also.length ? "each-side-claims" : "ask-neighbors"),
    steps: [
      { id: "each-side-claims", does: "几方各拿一个链接，逐项认下并写日期，或说为什么不归自己", wheels: ["who-handles"], features: ["who-handles"], done: null, ignored: "ask-neighbors" },
      { id: "ask-neighbors", does: "一个链接传给邻居，先数清有几户同样遇到", wheels: ["owner-survey"], features: ["ask-owners"], done: "joint-letter", ignored: "joint-letter", gap: "链接现在只能选项和留言：收不了各户的事实日期和材料，也不能匿名凑够再亮名（wheel_need 第 1 条）" },
      { id: "joint-letter", does: "凑够的几户合成一封联名信，各用自己的邮箱签", wheels: ["group-action"], features: ["group-action"], done: null, ignored: "call-meeting" },
      { id: "call-meeting", does: "董事会不理联名信：凑法定比例要求开业主大会", wheels: ["special-meeting"], features: ["petition"], done: null, ignored: null, gap: "开会要求也被不理之后，州机构或法院那一步没有接" },
    ],
  },
  {
    fork: "run-the-vote",
    start: () => "get-the-rules",
    steps: [
      { id: "get-the-rules", does: "书面要选举规则、业主名单、提名期限和点票安排", wheels: ["board-election"], features: ["board-election"], done: "collect-homes", ignored: "collect-homes" },
      { id: "collect-homes", does: "按户记谁亲自来、谁签委托票、谁寄选票，追没投的；人数不够改期接着数", wheels: ["election-votes", "special-meeting"], features: ["petition"], done: "watch-count", ignored: "challenge", gap: "监票只有一张各方认领的清单，没有现场封存的办法" },
      { id: "watch-count", does: "点票前：谁保管封好的票、谁点、谁能看，逐项让董事会、物业、监票人认下", wheels: ["who-handles"], features: ["who-handles"], done: null, ignored: "challenge" },
      { id: "challenge", does: "结果或程序有问题：要求保存并查看选票，指出违反的规则", wheels: ["board-election"], features: ["board-election", "hold-election"], done: null, ignored: null },
    ],
  },
];

export const pathFor = (fork: string): Path | null => PATHS.find((p) => p.fork === fork) ?? null;

/** 走完这一步、结果是这样，下一步是哪一步；null 是到头了。 */
export function nextStep(path: Path, stepId: string, outcome: Outcome): Step | null {
  const step = path.steps.find((s) => s.id === stepId);
  if (!step) throw new Error(`${path.fork}: no step ${stepId}`);
  const to = step[outcome];
  return to ? (path.steps.find((s) => s.id === to) ?? null) : null;
}
