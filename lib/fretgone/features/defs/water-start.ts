import type { ListedFeature } from "../types";

// 页面是专门写的（流程特殊），这里只把它登记进功能名单：给 AI 看的目录、谁能用、什么时候挑它。
export const waterStart: ListedFeature = {
  id: "water-start",
  pickNote: "Only when they do not know or have not said where the water comes from.",
  title: "Water coming in? Start here",
  what: "Not sure whose problem water coming in is? Say where it comes from, and we point you to the right letter.",
  example: "Water is dripping through my bedroom ceiling at 1412 Maple Court in Anchorage, Alaska, and I'm not sure whether it's coming from my unit, the common roof, or the unit above me. The stain appeared on Sunday, February 23, and it's getting bigger. I need to know whose responsibility this is before I call anyone. My name is Jordan Pike, 1412 Maple Court, Maple Court Homeowners Association.",
  href: "/#water-start-preview",
  audience: "owner",
  order: 180,
};
