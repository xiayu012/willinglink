// 推荐的一个输入：作品的通用生产记录（../record）。先拿一小部分批次并排试。
import { COMFY_FACTORY, isComfyGenome } from "../comfy/genome";
import { LATENT_FACTORY } from "../latent/genome";
import { storedRecords } from "../recipe/store";
import { recordOf } from "../record";
import { type Traits, traitsOf } from "../record/traits";

/** 多少批次用上生产记录。STREAM_RECORD_SHARE 可改（0 到 1），0 = 关掉；写错了也当关掉。 */
export function recordShare(): number {
  const raw = process.env.STREAM_RECORD_SHARE?.trim();
  const n = raw ? Number(raw) : 0.1;
  return n >= 0 && n <= 1 ? n : 0;
}

// 作品的记录写好就不再变，记在内存里，不用每次都向数据库要。
const REMEMBER = 10_000;
const KNOWN = new Map<string, Traits>();

/** 拿不到时返回 null，这一批就照原来的办法挑，不耽误刷。 */
export async function loadTraits(
  works: { id: string; genome: unknown }[]
): Promise<Map<string, Traits> | null> {
  try {
    const missing = works.filter((w) => !KNOWN.has(w.id));
    const stored = await storedRecords([...new Set(missing.map((w) => w.id))]);
    if (KNOWN.size + missing.length > REMEMBER) {
      KNOWN.clear();
    }
    const out = new Map<string, Traits>();
    for (const { id, genome } of works) {
      const known = KNOWN.get(id);
      const record = known
        ? null
        : recordOf({
            id,
            factory: isComfyGenome(genome) ? COMFY_FACTORY : LATENT_FACTORY,
            genome,
            parents: [],
            record: stored.get(id),
          });
      const traits = known ?? (record && traitsOf(record));
      if (traits) {
        KNOWN.set(id, traits);
        out.set(id, traits);
      }
    }
    return out;
  } catch (error) {
    console.error("[stream/traits]", error);
    return null;
  }
}
