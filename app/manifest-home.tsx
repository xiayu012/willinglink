import { ArrowRight, X } from "lucide-react";
import { MANIFESTS } from "@/lib/fretgone/features/defs";
import type { CardGroup } from "@/lib/fretgone/features/types";
import styles from "./home.module.css";
import { ManifestTool } from "./manifest-tool";

// 说明书功能在首页上的两处：分组里的卡片、点开后的弹层。都由说明书生成，加功能不用改首页。

/** 某个分组里的全部说明书功能卡片。 */
export function ManifestCards({ group }: { group: CardGroup }) {
  return (
    <>
      {MANIFESTS.filter((m) => m.card.group === group).map((m) => (
        <div key={m.id} className={styles.recordsEntry}>
          <div>
            <h2>{m.title}</h2>
            <p>{m.card.text ?? m.what}</p>
          </div>
          <a className={`${styles.serviceButton} ${styles.recordsStart}`} href={`#${m.id}-preview`}>
            {m.card.button} <ArrowRight size={17} aria-hidden="true" />
          </a>
        </div>
      ))}
    </>
  );
}

/** 全部说明书功能的弹层（链接 #<id>-preview 打开）。 */
export function ManifestSections() {
  return (
    <>
      {MANIFESTS.map((m) => (
        <section key={m.id} id={`${m.id}-preview`} className={styles.idrPreview} aria-label={m.title}>
          <a href="#resolution" className={styles.idrClose} aria-label={`Close ${m.title}`}>
            <X size={36} aria-hidden="true" />
          </a>
          <div className={styles.idrPanel}>
            <ManifestTool id={m.id} />
          </div>
        </section>
      ))}
    </>
  );
}
