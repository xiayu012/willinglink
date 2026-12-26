// 这一轮递上的功能里，有没有自己带地方办事的：自带页面的（签名链接、问每一户、照片记录），或信下面挂着法院表格、举报递交、盯期限的。
// 有的话不再替他追加“写出来”那一轮（2026-12-26 考卷：要罢免董事，签名页已经递上，又多写了一封要填八处的信）。只递了写信类的照旧接着写。
import { manifestById } from "@/lib/fretgone/features/registry";
import { hasBlocks } from "@/lib/fretgone/features/types";

export const ownPlace = (offers: readonly { id: string }[] | undefined) =>
  Boolean(offers?.some(({ id }) => { const m = manifestById(id); return !m || hasBlocks(m); }));
