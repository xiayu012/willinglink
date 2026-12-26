"use client";

import { paperLetter } from "@/lib/fretgone/mail/paper";
import { MAIL_PRICE } from "@/lib/fretgone/mail/price";
import styles from "./home.module.css";

// 要寄纸质件的信，给两个选项（2026-12-19 jimmy：用户出钱，也可能自己寄）。代寄还没开通（收款和邮寄账号未就绪），
// 只如实说“还没开”，点了只记一次兴趣并给一个发邮件的入口。我们只收邮费和手续费，不加价。
export function MailOptions({ letter, extra, selfOnly = false, zh = false, onPick }: { /** 只给自己寄那一段换成中文；代寄那段还没有中文。 */ zh?: boolean; /** true：只给“自己打印寄”，不提代寄。 */ selfOnly?: boolean; letter: string; /** 挂号信以外还要怎么寄（例如佛州调解要约要加寄一份平信）。 */ extra?: string; onPick: (step: "mail_self" | "mail_us") => void }) {
  const print = () => {
    onPick("mail_self");
    const w = window.open("", "_blank");
    if (!w) return;
    w.document.title = "Letter";
    const pre = w.document.createElement("pre");
    pre.style.cssText = "white-space:pre-wrap;font:12pt/1.5 Georgia,serif;margin:0.75in";
    // 自写信（selfOnly）没有现成抬头：补上日期、寄件人、收件地址和签名行。
    pre.textContent = selfOnly ? paperLetter(letter) : letter;
    w.document.body.appendChild(pre);
    w.print();
  };
  return (
    <div className={styles.recordsNote}>
      {selfOnly && zh ? <p><strong>也可以自己寄纸质信。</strong>打印出来签上名，到邮局寄 Certified Mail 并要 Return Receipt（挂号加回执）。收据和追踪号留好。一封大约 10 美元。</p> : <p><strong>{selfOnly ? "Or mail it yourself." : "Option 1: mail it yourself."}</strong> Print it, sign it, and ask at the post office for Certified Mail with Return Receipt. Keep the receipt and the tracking number. It costs about $10 a letter.{extra ? ` ${extra}` : ""}</p>}
      <button type="button" onClick={print} style={{ minHeight: 44, width: "100%", border: "1px solid var(--teal)", borderRadius: 8, background: "#fff", color: "var(--teal)", fontSize: 16, fontWeight: 600, textAlign: "center" }}>{selfOnly && zh ? "打印这封信" : "Print the letter"}</button>
      {!selfOnly && <>
        <p><strong>Option 2: we mail it for you.</strong> About {MAIL_PRICE} a letter, which is postage and the card fee only. We add nothing on top. This is not open yet.</p>
        <p><a href="mailto:contact@fretgone.com?subject=Tell%20me%20when%20you%20can%20mail%20letters" onClick={() => onPick("mail_us")}>Email us and we will tell you when it opens</a></p>
      </>}
    </div>
  );
}
