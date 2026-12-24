import type { ListedFeature } from "../types";

// 页面就是违规案的证据册（私人链接、取景框、文件指纹），业主自己开一本；停车、噪音、罚款的事没有别处收照片（2026-12-24）。
export const photoLog: ListedFeature = {
  id: "photo-log",
  title: "Keep a dated photo record",
  what: "Parking, noise, a fine or anything you need to show: take photos over time, each saved with its time, then attach them to your letter or print them.",
  pickNote: "When they need to show something that keeps happening or could change: a parked car, a mess, damage, the thing they were fined for.",
  example: "The neighbor's trailer is across my driveway again and the manager says there is no proof.",
  href: "/photo-log",
  audience: "owner",
  order: 81,
};
