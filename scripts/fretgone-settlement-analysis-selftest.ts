import assert from "node:assert/strict";

import { agreementPdf, isReadableAgreementPdf } from "../lib/fretgone/settlement/agreement-pdf";
import { composeSettlementAnalysis } from "../lib/fretgone/settlement/analysis";
import { researchSettlement } from "../lib/fretgone/settlement/research";

const input = {
  state: "WA",
  ownerStatement: "Water entered beneath the deck door. I would accept $350.",
  evidence: [
    {
      id: "terms",
      label: "Declaration, article 6",
      kind: "governing_documents" as const,
      text: "The association maintains waterproofing.",
    },
    {
      id: "quote",
      label: "Contractor quote, page 1",
      kind: "quote" as const,
      text: "Deck repair $1,200.00",
      amountCents: 120_000,
    },
  ],
};

const finding = {
  text: "The declaration assigns waterproofing maintenance to the HOA.",
  citations: [
    { id: "terms", excerpt: "The association maintains waterproofing." },
  ],
};
const line = {
  category: "normal_maintenance",
  quote: { id: "quote", excerpt: "Deck repair $1,200.00" },
  rationale: finding,
  lowHoaBps: 2_500,
  recommendedHoaBps: 5_000,
  highHoaBps: 7_500,
  life: null,
};

const raw = {
  missingEvidence: [],
  timeline: [
    {
      text: "The homeowner is willing to settle.",
      citations: [{ id: "owner_statement", excerpt: "I would accept $350." }],
    },
  ],
  responsibility: [finding],
  riskFlags: [],
  comparisons: [],
  costs: [line],
};

const result = composeSettlementAnalysis(input, raw);
assert.equal(result.status, "draft");
assert.equal(result.proposal?.lowCents, 30_000);
assert.equal(result.proposal?.recommendedCents, 60_000);
assert.equal(result.proposal?.highCents, 90_000);
const partialNarrative = composeSettlementAnalysis(input, {
  ...raw,
  responsibility: [finding, { text: "Unverifiable detail", citations: [{ id: "terms", excerpt: null }] }],
  riskFlags: [{ type: "fees", text: "Unverifiable fees", citations: [{ id: "terms" }] }],
});
assert.equal(partialNarrative.proposal?.recommendedCents, 60_000);
assert.doesNotMatch(partialNarrative.hoaDraft ?? "", /Unverifiable/);
assert.match(result.hoaDraft ?? "", /Deck repair \$1,200\.00/);
assert.match(result.hoaDraft ?? "", /Declaration, article 6/);
assert.doesNotMatch(
  result.hoaDraft ?? "",
  /\$(?:300|350|600|900)|14 days|Dear HOA|Proposed HOA contribution/
);

const noAmount = composeSettlementAnalysis(input, { ...raw, costs: [] });
assert.equal(noAmount.status, "needs_evidence");
assert.match(noAmount.hoaDraft ?? "", /waterproofing maintenance/);
assert.doesNotMatch(noAmount.hoaDraft ?? "", /would accept/);
const privateAmountInWords = composeSettlementAnalysis({
  ...input,
  ownerStatement: "I could live with three fifty.",
}, {
  ...raw,
  timeline: [{
    text: "The homeowner indicated flexibility.",
    citations: [{ id: "owner_statement", excerpt: "I could live with three fifty." }],
  }],
});
assert.doesNotMatch(privateAmountInWords.hoaDraft ?? "", /three fifty/);

const duplicate = composeSettlementAnalysis(input, {
  ...raw,
  costs: [line, line],
});
assert.equal(duplicate.proposal, null);
const fabricated = composeSettlementAnalysis(input, {
  ...raw,
  costs: [
    { ...line, quote: { id: "quote", excerpt: "Deck repair $9,000.00" } },
  ],
});
assert.equal(fabricated.proposal, null);
const valuationOnly = composeSettlementAnalysis({
  ...input,
  sources: [{ id: "life", title: "Life table", url: "https://example.invalid/table", kind: "valuation", text: "Wood framing: 25 years.", verifiedAt: "2026-12-05" }],
}, {
  ...raw,
  costs: [{ ...line, rationale: { text: "The HOA should contribute.", citations: [{ id: "life", excerpt: "Wood framing: 25 years." }] } }],
});
assert.equal(valuationOnly.proposal, null);
const fullSourceBudget = composeSettlementAnalysis({
  ...input,
  sources: [
    ...Array.from({ length: 15 }, (_, index) => ({
      id: `law-${index}`, title: "Test statute", url: "https://example.invalid/law",
      kind: "law" as const, jurisdiction: "WA", text: "Test upkeep provision.",
      verifiedAt: "2026-12-05",
    })),
    { id: "hud", title: "HUD useful life", url: "https://example.invalid/hud",
      kind: "valuation", text: "Wood framing: 25 years.", verifiedAt: "2026-12-05" },
  ],
}, {
  ...raw,
  responsibility: [
    { text: "Use 25 years as a reference.", citations: [{ id: "hud", excerpt: "Wood framing: 25 years." }] },
  ],
});
assert.match(fullSourceBudget.hoaDraft ?? "", /Use 25 years as a reference/);
const comparisonSource = {
  id: "opinion",
  title: "Synthetic published opinion",
  url: "https://example.invalid/opinion",
  kind: "judgment" as const,
  jurisdiction: "WA",
  text: "The court upheld the documented repair cost of $4,500 and awarded $800 in attorney fees.",
  outcomeCents: 450_000,
  outcomeDescription: "The court upheld $4,500 in documented repair costs.",
  verifiedAt: "2026-12-05",
};
const compared = composeSettlementAnalysis({ ...input, sources: [comparisonSource] }, {
  ...raw,
  comparisons: [
    { text: "The owner received a $4,500.00 settlement.", citations: [{ id: "opinion", excerpt: comparisonSource.text }] },
    { text: "The opinion awarded $50,000.", citations: [{ id: "opinion", excerpt: comparisonSource.text }] },
    { text: "The opinion awarded $800 in repair costs.", citations: [{ id: "opinion", excerpt: comparisonSource.text }] },
    { text: "The owner received fifty thousand dollars.", citations: [{ id: "opinion", excerpt: comparisonSource.text }] },
    { text: "An uncited result should not appear.", citations: [{ id: "unverified", excerpt: "The court awarded damages." }] },
  ],
});
assert.deepEqual(compared.comparisonSources, [{ title: comparisonSource.title, url: comparisonSource.url }]);
assert.equal(compared.comparisons.length, 1);
assert.match(compared.comparisons[0].text, /\$4,500/);
assert.equal(compared.comparisons[0].text, comparisonSource.outcomeDescription);
assert.match(compared.hoaDraft ?? "", /court upheld \$4,500/);
assert.match(compared.hoaDraft ?? "", /documented repair costs\. \(Synthetic published opinion\)/);
assert.doesNotMatch(compared.hoaDraft ?? "", /\$800|received a \$4,500 settlement/);
assert.doesNotMatch(compared.hoaDraft ?? "", /fifty thousand/);
assert.doesNotMatch(fabricated.hoaDraft ?? "", /\$9,000/);

const boardText = "The board accepted responsibility for the failed membrane.";
const notes = Array.from({ length: 16 }, (_, index) => ({
  id: `note-${index}`,
  party: "owner" as const,
  text: `Owner update ${index}`,
  at: new Date(Date.UTC(2026, 10, index + 2)).toISOString(),
}));
const withBoard = composeSettlementAnalysis(
  {
    ...input,
    submissions: [
      {
        id: "board",
        party: "hoa",
        text: boardText,
        at: "2026-11-01T00:00:00Z",
      },
      ...notes,
    ],
  },
  {
    ...raw,
    timeline: [
      { text: boardText, citations: [{ id: "board", excerpt: boardText }] },
    ],
  }
);
assert.equal(withBoard.timeline[0]?.text, boardText);

async function verifyResearch() {
  const originalFetch = globalThis.fetch;
  const originalToken = process.env.COURTLISTENER_API_TOKEN;
  process.env.COURTLISTENER_API_TOKEN = "offline-fixture";
  let query = "";
  globalThis.fetch = async (url) => {
    query = new URL(String(url)).searchParams.get("q") ?? "";
    return Response.json({ results: [
      { absolute_url: "/opinion/10/local-case/", caseName: "Local case", court_id: "washctapp" },
      { absolute_url: "/opinion/11/other-case/", caseName: "Other case", court_id: "calctapp" },
    ] });
  };
  try {
    const result = await researchSettlement("WA", "A pipe burst at 42 Example Lane and needs repair.");
    assert.match(query, /court_id:wash OR court_id:washctapp/);
    assert.match(query, /supply line/);
    assert.doesNotMatch(query, /Example Lane|assessment|roof/);
    assert.deepEqual(result.researchLeads.map((lead) => lead.id), ["courtlistener_lead_10"]);
    assert.equal(result.researchStatus, "matches");
    assert.equal(result.sources.some((source) => source.id === "courtlistener_lead_10"), false);

    const california = await researchSettlement("CA", "Water damaged a condo unit.");
    const affan = california.sources.find((source) => source.id === "ca_affan_portofino");
    assert.ok(affan);
    const withVerifiedAward = composeSettlementAnalysis({ ...input, state: "CA", sources: california.sources }, {
      ...raw,
      comparisons: [{
        text: "The association paid a $33,800 settlement.",
        citations: [{ id: affan.id, excerpt: "$33,800 for unit remediation and restoration" }],
      }],
    });
    assert.equal(withVerifiedAward.proposal?.totalSupportedCents, 120_000);
    assert.equal(withVerifiedAward.proposal?.recommendedCents, 60_000);
    assert.match(withVerifiedAward.hoaDraft ?? "", /preserved a \$33,800 award/);
    assert.doesNotMatch(withVerifiedAward.hoaDraft ?? "", /paid a \$33,800 settlement|\$350/);
    assert.ok(withVerifiedAward.hoaDraft?.includes(affan.url));
    globalThis.fetch = async () => Response.json({ results: [] });
    assert.equal((await researchSettlement("CA", "Water damage")).researchStatus, "no_matches");
    globalThis.fetch = async () => new Response(null, { status: 429 });
    assert.equal((await researchSettlement("CA", "Water damage")).researchStatus, "failed");
    delete process.env.COURTLISTENER_API_TOKEN;
    assert.equal((await researchSettlement("CA", "Water damage")).researchStatus, "disabled");
  } finally {
    globalThis.fetch = originalFetch;
    if (originalToken === undefined) delete process.env.COURTLISTENER_API_TOKEN;
    else process.env.COURTLISTENER_API_TOKEN = originalToken;
  }
}

verifyResearch().then(() => {
  return agreementPdf("Fixture agreement\n\nSample terms.");
}).then(async (pdf) => {
  assert.equal(await isReadableAgreementPdf(pdf), true);
  assert.equal(await isReadableAgreementPdf(pdf.subarray(0, 12)), false);
  console.log("Settlement evidence, allocation, research, PDF and outgoing draft checks passed.");
}).catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
