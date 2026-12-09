// 审查功能推荐信：只发一次，平实陈述能帮什么，不催促。
// 美国 CAN-SPAM：商业邮件须有退订方式和有效邮寄地址；没配置地址（FRETGONE_POSTAL_ADDRESS）就不发。
export function reviewOfferEmail(o: { state: string | null; unsubscribeLink: string; postalAddress: string }) {
  const law = o.state === "CA"
    ? "In California, the board reviews six financial items each month (Civil Code 5500). "
    : o.state === "NV"
      ? "In Nevada, the board reviews six financial items at a meeting at least every quarter (NRS 116.31083). "
      : "";
  return {
    subject: "A free hand with your board's financial review",
    text: [
      "Now that your board can see the association's bank account, here is one more thing we can help with, if it is useful.",
      "",
      `${law}When it suits you, email the month's statements, reconciliations or ledger to this address with "Monthly financial review" in the subject. We go through them and reply with what we reviewed and anything that may be worth a second look.`,
      "",
      "There is nothing you need to do if you don't want this.",
      "",
      `Stop these emails: ${o.unsubscribeLink}`,
      `FretGone, ${o.postalAddress}`,
    ].join("\n"),
  };
}
