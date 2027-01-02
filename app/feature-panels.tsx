"use client";

import { useState, useSyncExternalStore } from "react";
import { X } from "lucide-react";
import { MANIFESTS } from "@/lib/fretgone/features/defs";
import { POWERS } from "@/workers/gmail/owner-powers.mjs";
import styles from "./home.module.css";
import { AutoGrowDrafts } from "./auto-grow-drafts";
import { BankAccessPreview } from "./bank-access-preview";
import { CourtRecordsPreview } from "./court-records-preview";
import { FinancialObligationsPreview } from "./financial-obligations-preview";
import { GroupActionPreview } from "./group-action-preview";
import { IdrIntakePreview } from "./idr-intake-preview";
import { InjunctiveReliefPreview } from "./injunctive-relief-preview";
import { ManifestTool } from "./manifest-tool";
import { NeighborLeakPreview } from "./neighbor-leak-preview";
import { NeighborRulesPreview } from "./neighbor-rules-preview";
import { OwnerPowerPreview, type PowerId } from "./owner-power-preview";
import { ProfilePrefill } from "./profile-prefill";
import { SpecialMeetingPreview } from "./special-meeting-preview";
import { WaterStartPreview } from "./water-start-preview";

// 功能页浮层（链接 /#<编号>-preview，聊天、寄出的信和邮件里都有）。打开哪个才画哪个：
// 首页发给手机的只有搜索框，不带这一百多页表单（jimmy 2027-01-02）。开过的留着，关了再开字还在。
const POWER_IDS: PowerId[] = ["reject-budget", "hoa-audit", "hold-meeting", "hold-election", "reverse-rule", "binding-order"];

const subscribe = (changed: () => void) => {
  window.addEventListener("hashchange", changed);
  return () => window.removeEventListener("hashchange", changed);
};
const currentHash = () => window.location.hash.slice(1);

export function FeaturePanels() {
  const hash = useSyncExternalStore(subscribe, currentHash, () => "");
  const current = hash.endsWith("-preview") ? hash : "";
  const [opened, setOpened] = useState<string[]>([]);
  if (current && !opened.includes(current)) setOpened([...opened, current]);
  const has = (id: string) => opened.includes(id);
  const panel = (id: string) => ({ className: styles.idrPreview, "data-open": id === current || undefined });

  return (
    <>
      {MANIFESTS.map((m) => has(`${m.id}-preview`) && (
        <section key={m.id} id={`${m.id}-preview`} {...panel(`${m.id}-preview`)} aria-label={m.title}>
          <a href="#resolution" className={styles.idrClose} aria-label={`Close ${m.title}`}>
            <X size={36} aria-hidden="true" />
          </a>
          <div className={styles.idrPanel}>
            <ManifestTool id={m.id} />
          </div>
        </section>
      ))}
      {has("idr-preview") && (
        <section
          id="idr-preview"
          {...panel("idr-preview")}
          aria-label="IDR preview"
        >
          <a
            href="#resolution"
            className={styles.idrClose}
            aria-label="Close IDR preview"
          >
            <X size={36} aria-hidden="true" />
          </a>
          <div className={styles.idrPanel}>
            <ol className={styles.idrProgress}>
              <li aria-current="step" aria-label="Step 1" />
              <li>
                <span>Prepare your request</span>
              </li>
              <li>
                <span>Talk with your HOA</span>
              </li>
            </ol>
            <IdrIntakePreview subject="Formal IDR Request" />
          </div>
        </section>
      )}
      {has("court-records-preview") && (
        <section
          id="court-records-preview"
          {...panel("court-records-preview")}
          aria-label="Court-backed HOA records request"
        >
          <a href="#resolution" className={styles.idrClose} aria-label="Close court-backed records request">
            <X size={36} aria-hidden="true" />
          </a>
          <div className={styles.idrPanel}>
            <CourtRecordsPreview />
          </div>
        </section>
      )}
      {has("special-meeting-preview") && (
        <section
          id="special-meeting-preview"
          {...panel("special-meeting-preview")}
          aria-label="Special meeting petition"
        >
          <a href="#resolution" className={styles.idrClose} aria-label="Close Special meeting petition">
            <X size={36} aria-hidden="true" />
          </a>
          <div className={styles.idrPanel}>
            <SpecialMeetingPreview />
          </div>
        </section>
      )}
      {has("water-start-preview") && (
        <section
          id="water-start-preview"
          {...panel("water-start-preview")}
          aria-label="Water coming in? Start here"
        >
          <a href="#resolution" className={styles.idrClose} aria-label="Close Water coming in? Start here">
            <X size={36} aria-hidden="true" />
          </a>
          <div className={styles.idrPanel}>
            <WaterStartPreview />
          </div>
        </section>
      )}
      {has("neighbor-leak-preview") && (
        <section
          id="neighbor-leak-preview"
          {...panel("neighbor-leak-preview")}
          aria-label="Water from your neighbor's unit"
        >
          <a href="#resolution" className={styles.idrClose} aria-label="Close Water from your neighbor's unit">
            <X size={36} aria-hidden="true" />
          </a>
          <div className={styles.idrPanel}>
            <NeighborLeakPreview />
          </div>
        </section>
      )}
      {has("neighbor-rules-preview") && (
        <section
          id="neighbor-rules-preview"
          {...panel("neighbor-rules-preview")}
          aria-label="A neighbor is breaking the rules"
        >
          <a href="#resolution" className={styles.idrClose} aria-label="Close A neighbor is breaking the rules">
            <X size={36} aria-hidden="true" />
          </a>
          <div className={styles.idrPanel}>
            <NeighborRulesPreview />
          </div>
        </section>
      )}
      {has("group-action-preview") && (
        <section
          id="group-action-preview"
          {...panel("group-action-preview")}
          aria-label="Do it together with your neighbors"
        >
          <a href="#resolution" className={styles.idrClose} aria-label="Close Do it together with your neighbors">
            <X size={36} aria-hidden="true" />
          </a>
          <div className={styles.idrPanel}>
            <GroupActionPreview />
          </div>
        </section>
      )}
      {has("bank-access-preview") && (
        <section
          id="bank-access-preview"
          {...panel("bank-access-preview")}
          aria-label="Bank access package"
        >
          <a href="#resolution" className={styles.idrClose} aria-label="Close bank access package">
            <X size={36} aria-hidden="true" />
          </a>
          <div className={`${styles.idrPanel} ${styles.idrPanelFit}`}>
            <BankAccessPreview />
          </div>
        </section>
      )}
      {has("financial-obligations-preview") && (
        <section
          id="financial-obligations-preview"
          {...panel("financial-obligations-preview")}
          aria-label="Make your HOA fulfill its financial obligations"
        >
          <a href="#resolution" className={styles.idrClose} aria-label="Close Make your HOA fulfill its financial obligations">
            <X size={36} aria-hidden="true" />
          </a>
          <div className={styles.idrPanel}>
            <FinancialObligationsPreview />
          </div>
        </section>
      )}
      {has("injunctive-relief-preview") && (
        <section
          id="injunctive-relief-preview"
          {...panel("injunctive-relief-preview")}
          aria-label="Injunctive relief"
        >
          <a href="#resolution" className={styles.idrClose} aria-label="Close Injunctive relief">
            <X size={36} aria-hidden="true" />
          </a>
          <div className={styles.idrPanel}>
            <ol className={styles.idrProgress}>
              <li aria-current="step" aria-label="Step 1" />
              <li>
                <span>Prepare your case</span>
              </li>
              <li>
                <span>Ask the court for an order</span>
              </li>
            </ol>
            <InjunctiveReliefPreview />
          </div>
        </section>
      )}
      {POWER_IDS.map((id) => has(`${id}-preview`) && (
        <section key={id} id={`${id}-preview`} {...panel(`${id}-preview`)} aria-label={POWERS[id].title}>
          <a href="#resolution" className={styles.idrClose} aria-label={`Close ${POWERS[id].title}`}>
            <X size={36} aria-hidden="true" />
          </a>
          <div className={styles.idrPanel}>
            <OwnerPowerPreview id={id} />
          </div>
        </section>
      ))}
      {has("adr-preview") && (
        <section
          id="adr-preview"
          {...panel("adr-preview")}
          aria-label="ADR preview"
        >
          <a
            href="#resolution"
            className={styles.idrClose}
            aria-label="Close ADR preview"
          >
            <X size={36} aria-hidden="true" />
          </a>
          <div className={styles.idrPanel}>
            <ol className={styles.idrProgress}>
              <li aria-current="step" aria-label="Step 1" />
              <li>
                <span>Prepare your request</span>
              </li>
              <li>
                <span>Explore a way forward</span>
              </li>
            </ol>
            <IdrIntakePreview mode="adr" subject="Formal ADR Request" />
          </div>
        </section>
      )}
      <ProfilePrefill panel={current} />
      <AutoGrowDrafts />
    </>
  );
}
