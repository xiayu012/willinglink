// 公开页面的 Markdown / llms.txt 版本：给 AI 抓取用，内容跟 HTML 页面同源（buildDraft）。
import {
  type Draft,
  factsHeading,
  FLOW_IDS,
  FLOWS,
  type FlowId,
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
    `- Gmail on the web: ${d.links.gmail}`,
    `- Outlook on the web: ${d.links.outlook}`,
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
      (id) => `- [${FLOWS[id].title}](${SITE}/open/${id}.md): ${FLOWS[id].when}`
    ),
    "",
    "## Direct links",
    "",
    `- One state, one letter: ${SITE}/open/{flow}/{state}.md, for example ${SITE}/open/fine-dispute/illinois.md?kind=condo`,
    `- JSON: ${SITE}/api/open/draft?flow={flow}&state={state} returns to, cc, subject, body and mailto / Gmail / Outlook links.`,
    "- Query parameters fill in the owner's details: to, hoa, name, home, and per letter fines, problems, details, request, phone. Each page lists them.",
    "",
    "## Optional",
    "",
    `- [Everything on one page](${SITE}/open)`,
    `- [FretGone home](${SITE}/)`,
  ].join("\n");
}
