import "server-only";

// 图片放在文件托管（Vercel Blob），不放数据库（2026-12-15 老板：“流量的需求，肯定不是走传统数据库”）。
// 那天图片把数据库一个月的免费流量用完，信息流和 HOA 两个网站一起停了。
// 地址只由作品编号决定，不用查库就知道图在哪；浏览器直接找文件托管要图，不经过我们的服务器。
import { createHmac } from "node:crypto";
import { del, put } from "@vercel/blob";

const YEAR = 31_536_000;

/** 托管处的公开地址前缀：口令里带着仓库编号。没配口令就是 null。 */
function base(): string | null {
  const store = process.env.BLOB_READ_WRITE_TOKEN?.split("_")[3];
  return store
    ? `https://${store.toLowerCase()}.public.blob.vercel-storage.com/stream`
    : null;
}

export function hostedUrl(id: string): string | null {
  const b = base();
  return b && `${b}/${id}`;
}

export async function hostImage(id: string, bytes: Uint8Array, mime: string) {
  await put(`stream/${id}`, Buffer.from(bytes), {
    access: "public",
    addRandomSuffix: false,
    contentType: mime,
    cacheControlMaxAge: YEAR,
  });
}

/** 托管处有没有这张，有多大。没有返回 null。 */
export async function hostedSize(id: string): Promise<number | null> {
  const url = hostedUrl(id);
  if (!url) {
    return null;
  }
  const res = await fetch(url, { method: "HEAD", cache: "no-store" });
  return res.ok ? Number(res.headers.get("content-length") ?? 0) : null;
}

export async function fetchHosted(
  id: string
): Promise<{ bytes: Uint8Array; mime: string } | null> {
  const url = hostedUrl(id);
  const res = url ? await fetch(url) : null;
  return res?.ok
    ? {
        bytes: new Uint8Array(await res.arrayBuffer()),
        mime: res.headers.get("content-type") ?? "image/webp",
      }
    : null;
}

/**
 * 底稿（放大前的小图）放在另一个地址，地址里带一段用口令算出来的尾巴：
 * 底稿没有角标，不能让人拿着作品编号就猜到它在哪。
 */
const draftName = (id: string) =>
  `draft/${id}-${createHmac("sha256", process.env.BLOB_READ_WRITE_TOKEN ?? "")
    .update(`draft:${id}`)
    .digest("hex")
    .slice(0, 32)}`;

export const hostDraft = (id: string, bytes: Uint8Array, mime: string) =>
  hostImage(draftName(id), bytes, mime);

/** 没有（早先的作品没存过）、或拿不到，返回 null。 */
export const fetchDraft = (id: string) =>
  fetchHosted(draftName(id)).catch(() => null);

export async function unhost(ids: string[]) {
  const urls = ids
    .flatMap((id) => [id, draftName(id)])
    .map(hostedUrl)
    .filter((u): u is string => u !== null);
  if (urls.length > 0) {
    await del(urls);
  }
}
