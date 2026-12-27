/** 几只手已经能办的旧页面：不再摆到 AI 眼前（jimmy 2026-12-27）。页面和里面的案子都还在。 */
export const REPLACED = ["ask-owners", "set-monthly-dues", "petition", "amendment", "decide-without-meeting", "who-handles", "group-action", "photo-log",
  // 页面做的只是一封信（send_letter）。
  "idr", "adr", "third-party-note", "water-start", "neighbor-letter", "neighbor-leak",
  // 联名信、请邻居签（ask_people 收签名，send_letter 寄出）。
  "neighbor-rules", "financial-obligations", "reverse-rule", "hold-meeting", "hold-election", "reject-budget", "hoa-audit",
  // 发给每一户的署名短说明（ask_people 的 none；要打印塞门，它的页面上有原文）。
  "every-home-note",
  // 禁止骚扰令（fill_form 填表写陈述，photo_record 开证据册）。
  "harassment-order",
  // 紧急叫停（fill_form 出材料，photo_record 开证据册，ask_people 收邻居陈述）。
  "urgent-stop",
  // 损坏索赔（open_claim 直接开案，页面只接着办）。
  "damage",
  // 对照他给的规则看照片（photo_record 的照片回到那件事时 AI 看得到，2026-12-27 线上走过）。
  "inspection",
  // 加州那套小额诉讼表 fill_form 能填，别的州这页只讲步骤。
  "court-records",
  // fill_form 出同一份材料、由代码原样给他；信那一种走寄信那只手（hands/court-packet.ts）。
  "binding-order", "tow-notice",
  // 同上；以前收到的联名签名自动带进材料（workers/gmail/signed-texts.mjs）。
  "injunctive-relief",
  // 开董事会定银行签字人（call_board_meeting 走同一个开会接口）。
  "bank-access"];
