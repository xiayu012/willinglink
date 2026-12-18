import type { ListedFeature } from "../types";

// 页面是专门写的（流程特殊），这里只把它登记进功能名单：给 AI 看的目录、谁能用、什么时候挑它。
export const contractor: ListedFeature = {
  id: "contractor",
  title: "Stop a contractor bothering you",
  what: "Crew starting at 6 a.m., working on your lot, or blocking your driveway? Email them and copy the association. Not for damage a contractor caused to your property: use a free letter for that.",
  example: "Starting Monday, March 9, a roofing crew from Ridgeline Exteriors has been arriving at 6 a.m. and parking across my driveway at 214 Cedar Hollow Lane in Mobile, Alabama. Their trucks blocked me in twice this week, and I have a 7 a.m. shift at the hospital. I'd like them to start after 8 a.m. and keep the driveway clear. My name is Denise Harmon, 214 Cedar Hollow Lane, Cedar Hollow Homeowners Association.",
  href: "/#contractor-notice-preview",
  audience: "owner",
  order: 140,
};
