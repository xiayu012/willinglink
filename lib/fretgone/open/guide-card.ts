// 内行卡（2026-12-19 jimmy：导购要懂功能、懂州、像人一样）：开发每个功能时定下的取舍，光读信看不出来。
// 只在推荐核对那一步、只给候选功能看。每条都来自该功能的代码注释和条文记录，没读过的不写。
// 一个功能一张，放在 guide-cards/<功能编号>.ts，自动收齐（scripts/gen-feature-index.mjs）。
export type Card = { use: string; avoid: string; cannot: string };
