import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { loadActivePlan, loadPhotoPrompt } from "@/lib/fretgone/emergency/store";
import { reportBodyTemplate, reportSubjectLine, vendorList } from "@/workers/gmail/emergency-repair.mjs";
import { DraftLinks } from "../../webmail-links";
import styles from "../../settlement/settlement.module.css";

export const metadata: Metadata = { title: "Report an emergency repair | FretGone", robots: { index: false, follow: false }, referrer: "no-referrer" };
export const dynamic = "force-dynamic";

// 业主报修页（2026-12-10）：业主通知里原来是一长串 mailto 链接。现在放这一页的短链接：
// 911 提醒、董事会批准的供应商（手机上点号码直接拨），再给 Gmail / Outlook / 邮件 App 三个按钮打开写好的报修信。
export default async function EmergencyReportPage({ params }: { params: Promise<{ ref: string }> }) {
  const { ref } = await params;
  const plan = /^[a-z0-9]{6,12}$/.test(ref) ? await loadActivePlan(ref).catch(() => null) : null;
  if (!plan) notFound();
  const vendors = vendorList(plan.vendors);
  // 需求 #9：开关打开的小区提醒业主附照片；关着时页面和以前一样。
  const photos = await loadPhotoPrompt(plan.reference).catch(() => false);
  return (
    <main className={styles.page}>
      <h1>Report an emergency repair{plan.community ? ` at ${plan.community}` : ""}</h1>
      <p className={styles.lead}><strong>Fire, a gas smell, or someone hurt: call 911 first.</strong></p>
      <p className={styles.lead}>Emergencies are: {plan.definition}</p>
      {vendors.length > 0 && (
        <>
          <p className={styles.lead}>Call now{plan.cap ? ` (approved up to $${Number(plan.cap).toLocaleString("en-US")})` : ""}:</p>
          <ul>
            {vendors.map((v: { trade: string; name: string; phone: string }) => (
              <li key={`${v.name}${v.phone}`}>
                {v.trade ? `${v.trade}: ` : ""}{v.name}
                {v.phone ? <>, <a href={`tel:${v.phone.replace(/[^\d+]/g, "")}`}>{v.phone}</a></> : null}
              </li>
            ))}
          </ul>
        </>
      )}
      <p className={styles.lead}>Send the report below. Our AI contacts the right repair company right away.</p>
      <DraftLinks className={styles.primary} to="contact@fretgone.com" subject={reportSubjectLine(plan.reference)} body={reportBodyTemplate({ photos })} />
      <p className={styles.muted}>{photos ? "What, where, and your phone. Attach photos if you can. They go to the repair company." : "What, where, and your phone."}</p>
    </main>
  );
}
