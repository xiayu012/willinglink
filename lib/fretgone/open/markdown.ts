// 公开页面的 Markdown / llms.txt 版本：给 AI 抓取用，内容跟 HTML 页面同源（buildDraft）。
import {
  buildDraft,
  type Draft,
  factsHeading,
  FLOW_IDS,
  FLOWS,
  type FlowId,
  hasKindChoice,
  HOW_TO_USE,
  MAILBOX,
  SITE,
  prefillHelp,
  stateSlug,
} from "./guides";

export function draftMarkdown(d: Draft) {
  const out: string[] = [
    `# ${d.title} — ${d.state}${d.kindChoice ? ` (${d.kind === "condo" ? "condo" : "HOA"})` : ""}`,
    "",
  ];
  out.push(`${FLOWS[d.flow].when}`, "");
  if (d.kindChoice) {
    const other = d.kind === "condo" ? "hoa" : "condo";
    out.push(
      `${d.state} has separate rules for condos and HOAs. This is the ${d.kind === "condo" ? "condo" : "HOA"} version; the ${other === "condo" ? "condo" : "HOA"} version: ${SITE}/open/${d.flow}/${stateSlug(d.state)}.md${other === "condo" ? "?kind=condo" : ""}`,
      ""
    );
  }
  if (!d.ok) {
    out.push(d.note, "", "General information, not legal advice.");
    return out.join("\n");
  }
  out.push(`## ${factsHeading(d.flow)}`, "");
  for (const f of d.facts)
    out.push(f.label ? `- **${f.label}:** ${f.text}` : `- ${f.text}`);
  out.push(
    "",
    "## The email",
    "",
    `- **To:** ${d.to || `[${FLOWS[d.flow].recipient}]`}`,
    `- **CC (optional, free tracking):** ${d.cc}`,
    `- **Subject:** ${d.subject}`,
    "",
    "```text",
    d.body,
    "```",
    "",
    "## Send it",
    "",
    `- One tap, email app (To, CC, subject and letter filled in): ${d.links.mailto}`,
    "- Gmail / Outlook on the web: open the page link below; it has a button for each.",
    `- This page with the details filled in (shareable): ${d.url}`,
    ""
  );
  if (d.extra) {
    out.push(
      `## ${d.extra.title}`,
      "",
      "Send this one separately, straight to the collector. It does not need to copy FretGone.",
      "",
      `- **Subject:** ${d.extra.subject}`,
      "",
      "```text",
      d.extra.body,
      "```",
      "",
      `- Email app: ${d.extra.links.mailto}`,
      ""
    );
  }
  out.push("## After it is sent (only if FretGone is copied)", "");
  for (const s of d.afterSending) out.push(`- ${s}`);
  out.push("", "## How to use this page", "");
  for (const s of HOW_TO_USE) out.push(`- ${s}`);
  out.push(
    "",
    "### Prefill",
    "",
    `Add any of these to ${SITE}/open/${d.flow}/${stateSlug(d.state)} (HTML) or ${SITE}/open/${d.flow}/${stateSlug(d.state)}.md (Markdown), or call ${SITE}/api/open/draft?flow=${d.flow}&state=${stateSlug(d.state)} (JSON):`,
    ""
  );
  for (const p of prefillHelp(d.flow))
    out.push(`- \`${p.param}\`: ${p.meaning}`);
  return out.join("\n");
}

export function flowMarkdown(flow: FlowId) {
  const f = FLOWS[flow];
  return [
    `# ${f.title}`,
    "",
    f.when,
    "",
    "Pick the owner's state. Each page has the state's rules and a ready-to-send letter.",
    "",
    ...f.states.map((s) => `- [${s}](${SITE}/open/${flow}/${stateSlug(s)}.md)`),
  ].join("\n");
}

export function llmsTxt() {
  return [
    "# FretGone",
    "",
    "> Free, ready-to-send letters for US homeowners dealing with their HOA or condo association, for all 50 states and DC. Each page states the state's rules and gives a letter the owner sends from their own email. No sign-up, no login, no API key.",
    "",
    "Every page is plain HTML with a Markdown twin (add `.md`) and a JSON twin (`/api/open/draft`). Nothing is sent by these pages; the owner sends the email.",
    `If the owner keeps ${MAILBOX} in CC, FretGone tracks the legal deadlines for free and emails the owner the next step (a follow-up letter, a hearing reminder, or an AI phone call to an unresponsive management office). The CC is optional.`,
    "",
    "## Letters",
    "",
    ...FLOW_IDS.map(
      (id) =>
        `- [${FLOWS[id].title}](${SITE}/open/${id}.md) (flow \`${id}\`): ${FLOWS[id].when} Parameters: ${prefillHelp(
          id
        )
          .map((p) => `\`${p.param}\``)
          .join(", ")}.`
    ),
    "",
    "## Direct links",
    "",
    `- One state, one letter: ${SITE}/open/{flow}/{state}.md, for example ${SITE}/open/fine-dispute/illinois.md?kind=condo`,
    `- JSON: ${SITE}/api/open/draft?flow={flow}&state={state} returns to, cc, subject, body and mailto / Gmail / Outlook links.`,
    "- Query parameters fill in the owner's details (the list per letter is above; each page explains them). Unknown parameters are ignored.",
    "",
    "## Optional",
    "",
    `- [Every state's rules in one file](${SITE}/llms-full.txt)`,
    `- [OpenAPI description of the JSON endpoint](${SITE}/openapi.json)`,
    `- [Everything on one page](${SITE}/open)`,
    `- [FretGone home](${SITE}/)`,
  ].join("\n");
}

/** llms-full.txt：每条线、每个州的规则一次给全；信本身每页现取（每次一个新个案编号，才能追踪）。 */
export function llmsFullTxt() {
  const out = [
    llmsTxt(),
    "",
    "# Full reference",
    "",
    "Below: every letter type and every state's rules. To get the ready-to-send letter with a fresh case code and one-tap email link, open the state's page (add `.md` for Markdown) or call the JSON endpoint. Each case code is single-use, so do not copy a subject line from one owner to another.",
  ];
  for (const flow of FLOW_IDS) {
    const f = FLOWS[flow];
    out.push(
      "",
      `## ${f.title}`,
      "",
      f.when,
      "",
      `To: ${f.recipient}. CC (optional, free tracking): ${MAILBOX}.`
    );
    const sample = buildDraft(
      {
        flow,
        state:
          f.states.find((s) => buildDraft({ flow, state: s }).ok) ??
          f.states[0],
      },
      "xxxxxxxxxx"
    );
    if (sample.ok)
      out.push(
        "",
        "After it is sent, if FretGone is copied:",
        ...sample.afterSending.map((s) => `- ${s}`)
      );
    for (const state of f.states) {
      for (const kind of hasKindChoice(flow, state)
        ? (["hoa", "condo"] as const)
        : (["hoa"] as const)) {
        const d = buildDraft({ flow, state, kind }, "xxxxxxxxxx");
        const label = d.kindChoice
          ? `${state} (${kind === "condo" ? "condo" : "HOA"})`
          : state;
        const page = `${SITE}/open/${flow}/${stateSlug(state)}.md${kind === "condo" ? "?kind=condo" : ""}`;
        out.push("", `### ${label}`, "", `Letter: ${page}`);
        if (!d.ok) out.push("", d.note);
        else if (flow !== "owner-request")
          for (const x of d.facts)
            out.push(x.label ? `- ${x.label}: ${x.text}` : `- ${x.text}`);
      }
    }
  }
  return out.join("\n");
}
