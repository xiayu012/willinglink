import "server-only";

// 每张新图的 AI 标记和查验（加州 AI 透明法 SB 942，2026-09-30 的 SB 1000 起不看用户多少）。见 README.md。
import postgres from "postgres";
import sharp from "sharp";
import { addMark, readMark } from "./watermark";
import { WORDS } from "./words";

export const PROVIDER = "WillingLink (FretGone LLC)";
export const SYSTEM = "WillingLink Image Generator";
/** 换了画图的办法就往上加 */
export const VERSION = "1.0";
const SITE = "https://willinglink.com";
const UUID = /[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}/;

/** 文件里那段机器能读的说明。字段用 IPTC 的通用写法，别家的工具也认得。 */
const label = (id: string, at: Date) => `<?xpacket begin="\uFEFF" id="W5M0MpCehiHzreSzNTczkc9d"?>
<x:xmpmeta xmlns:x="adobe:ns:meta/"><rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#"><rdf:Description rdf:about=""
 xmlns:dc="http://purl.org/dc/elements/1.1/"
 xmlns:xmp="http://ns.adobe.com/xap/1.0/"
 xmlns:photoshop="http://ns.adobe.com/photoshop/1.0/"
 xmlns:Iptc4xmpExt="http://iptc.org/std/Iptc4xmpExt/2008-02-29/"
 dc:identifier="${id}"
 xmp:CreateDate="${at.toISOString()}"
 xmp:CreatorTool="${SYSTEM} ${VERSION}"
 photoshop:Credit="${PROVIDER}"
 photoshop:Source="${SITE}"
 Iptc4xmpExt:DigitalSourceType="http://cv.iptc.org/newscodes/digitalsourcetype/trainedAlgorithmicMedia"
 Iptc4xmpExt:AISystemUsed="${SYSTEM}"
 Iptc4xmpExt:AISystemVersionUsed="${VERSION}">
<dc:description><rdf:Alt>
<rdf:li xml:lang="x-default">AI-generated. Created by ${SYSTEM} ${VERSION}, ${PROVIDER}. Check it: ${SITE}/verify</rdf:li>
<rdf:li xml:lang="zh">AI 生成。willinglink.com</rdf:li>
</rdf:Alt></dc:description>
</rdf:Description></rdf:RDF></x:xmpmeta>
<?xpacket end="w"?>`;

/** 手机上刷的时候，宽的图左右会被裁掉，字要写在裁不到的地方。 */
const PHONE = 0.49;

/** 左上角写一行小字。 */
async function writeOn(image: Uint8Array) {
  const { width, height } = await sharp(image).metadata();
  const seen = Math.min(width, height * PHONE);
  const wide = Math.round(seen * 0.4);
  const words = await sharp(Buffer.from(WORDS.png, "base64"))
    .resize({ width: wide })
    .toBuffer();
  return await sharp(image)
    .composite([
      {
        input: words,
        left: Math.round((width - seen) / 2 + seen * 0.03),
        top: Math.round(seen * 0.03),
      },
    ])
    .png({ compressionLevel: 1 })
    .toBuffer();
}

/** 给一张新图加上三种标记：角上的小字、文件里的说明、藏在画面里的编号。压缩完自己读一遍，读不出就加重再来。 */
export async function markImage(
  id: string,
  bytes: Uint8Array
): Promise<{ bytes: Uint8Array; mime: string }> {
  const xmp = label(id, new Date());
  const short = id.replaceAll("-", "").slice(0, 12);
  const written = await writeOn(bytes);
  let out: Buffer | null = null;
  for (const push of [0.8, 1.2, 1.8, 2.6, 3.8]) {
    out = await (await addMark(written, id, push))
      .webp({ quality: 85 })
      .withXmp(xmp)
      .toBuffer();
    // 存下来的读得出还不够，要再经得起别人缩小、压一遍。
    const worn = await sharp(out)
      .resize(480, 800, { fit: "inside" })
      .jpeg({ quality: 70 })
      .toBuffer();
    if ((await readMark(worn)) === short) {
      return { bytes: new Uint8Array(out), mime: "image/webp" };
    }
  }
  console.warn("[stream/mark] weak watermark", id);
  return { bytes: new Uint8Array(out as Buffer), mime: "image/webp" };
}

export type Provenance = {
  ours: boolean;
  /** 靠哪种标记认出来的 */
  found: ("label" | "watermark")[];
  provider?: string;
  system?: string;
  version?: string;
  action?: "created";
  created_at?: string;
  id?: string;
};

/** 这张图是不是我们画的。不存上传的图，也不说是谁画的、说了什么。 */
export async function verifyImage(bytes: Uint8Array): Promise<Provenance> {
  const { xmp } = await sharp(bytes).metadata();
  const text = xmp?.toString("utf8") ?? "";
  const labelled = text.includes(SYSTEM)
    ? (text.match(UUID)?.[0] ?? null)
    : null;
  const marked = await readMark(bytes);
  // 画面里的标记比文件里的说明难改，两个对不上时信画面里的。
  const key = marked ?? labelled?.replaceAll("-", "").slice(0, 12);
  const url = process.env.POSTGRES_URL?.trim();
  if (!(key && url)) {
    return { ours: false, found: [] };
  }
  const from = (tail: string) =>
    `${key.slice(0, 8)}-${key.slice(8)}-${[4, 4, 12].map((n) => tail.repeat(n)).join("-")}`;
  const sql = postgres(url, { max: 1, idle_timeout: 5 });
  try {
    const rows = await sql<{ id: string; at: Date }[]>`
      select a.id::text, coalesce(i.created_at, a.created_at) as at
      from stream.artifact a left join stream.image i on i.artifact_id = a.id
      where a.id between ${from("0")}::uuid and ${from("f")}::uuid limit 2`;
    const row = marked ? rows[0] : rows.find((r) => r.id === labelled);
    if (!row) {
      return { ours: false, found: [] };
    }
    return {
      ours: true,
      found: [
        ...(labelled === row.id ? (["label"] as const) : []),
        ...(marked ? (["watermark"] as const) : []),
      ],
      provider: PROVIDER,
      system: SYSTEM,
      version: text.match(/AISystemVersionUsed="([\d.]+)"/)?.[1] ?? VERSION,
      action: "created",
      created_at: row.at.toISOString(),
      id: row.id,
    };
  } finally {
    await sql.end();
  }
}
