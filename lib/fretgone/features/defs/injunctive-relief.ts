import type { ListedFeature } from "../types";

// 页面是专门写的（ADR 谈不拢之后，请法院命令 HOA 履行）。2026-12-18 jimmy 同意登记进名单，导购才挑得到它。
export const injunctiveRelief: ListedFeature = {
  id: "injunctive-relief",
  title: "Injunctive relief: ask a court to order the HOA to act",
  what: "When talking it out and mediation did not work: prepare a request for a court order that makes the HOA do what it must, or stop what it may not do.",
  href: "/#injunctive-relief-preview",
  pickNote: "A last step, only when they say IDR, mediation or repeated written requests already failed, or they ask about going to court.",
  audience: "owner",
  order: 380,
};
