import type { ListedFeature } from "../types";

// 页面是专门写的（流程特殊），这里只把它登记进功能名单：给 AI 看的目录、谁能用、什么时候挑它。
export const accountDispute: ListedFeature = {
  id: "account-dispute",
  title: "Dispute an HOA bill",
  what: "Wrong charges, late fees, a repair charge, a payment plan, collection or court papers over dues.",
  example: "My name is Kevin Alvarez, and I live at 5530 Desert Iris Way in Henderson, Nevada, in the Desert Iris HOA. The association charged me a $75 late fee in August even though I paid my $420 dues on August 1, and now I've received a collection notice. I need to dispute these charges and get my account corrected.",
  href: "/#account-dispute-preview",
  audience: "owner",
  order: 60,
};
