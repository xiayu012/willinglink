// /openapi.json：/api/open/draft 的机器可读说明（OpenAPI 3.1）。GPT Actions、agent 框架照着它就能调用。
import { FLOW_IDS, FLOWS, SITE, stateSlug } from "./guides";

export function openApi() {
  const states = [
    ...new Set(FLOW_IDS.flatMap((f) => FLOWS[f].states.map(stateSlug))),
  ];
  const str = (description: string, extra: object = {}) => ({
    type: "string",
    description,
    ...extra,
  });
  return {
    openapi: "3.1.0",
    info: {
      title: "FretGone open letters",
      version: "1.0.0",
      description:
        "Ready-to-send letters for US homeowners dealing with their HOA or condo association, using each state's law. Free, no key. Nothing is sent: the homeowner sends the email from their own account. The cc address is optional and turns on free deadline tracking. General information, not legal advice. Human-readable guide: " +
        `${SITE}/llms.txt`,
    },
    servers: [{ url: SITE }],
    paths: {
      "/api/open/draft": {
        get: {
          operationId: "draftHoaLetter",
          summary: "Write a state-law letter for a homeowner",
          description: FLOW_IDS.map((f) => `${f}: ${FLOWS[f].when}`).join(" "),
          parameters: [
            {
              name: "flow",
              in: "query",
              required: true,
              schema: { type: "string", enum: FLOW_IDS },
            },
            {
              name: "state",
              in: "query",
              required: true,
              schema: str("US state or District of Columbia, as a slug", {
                enum: states,
              }),
            },
            {
              name: "kind",
              in: "query",
              schema: { type: "string", enum: ["hoa", "condo"] },
            },
            {
              name: "to",
              in: "query",
              schema: str("Recipient email(s), comma-separated"),
            },
            { name: "hoa", in: "query", schema: str("Association name") },
            { name: "name", in: "query", schema: str("Homeowner's name") },
            {
              name: "home",
              in: "query",
              schema: str("Homeowner's address and unit"),
            },
            {
              name: "fines",
              in: "query",
              schema: str(
                "fine-dispute: each fine (amount, date, reason), separated by |"
              ),
            },
            {
              name: "problems",
              in: "query",
              schema: str(
                "account-dispute: misapplied, fees, chargeback, plan, collection, separated by |"
              ),
            },
            {
              name: "details",
              in: "query",
              schema: str("account-dispute: amounts and dates"),
            },
            {
              name: "request",
              in: "query",
              schema: str("owner-request: what the owner needs and by when"),
            },
            {
              name: "phone",
              in: "query",
              schema: str("owner-request: management office phone"),
            },
          ],
          responses: {
            "200": {
              description:
                "The letter. ok=false means the state has no law for this, and note explains why.",
              content: {
                "application/json": {
                  schema: {
                    type: "object",
                    properties: {
                      ok: { type: "boolean" },
                      to: { type: "string" },
                      cc: { type: "string" },
                      subject: {
                        type: "string",
                        description:
                          "Contains a single-use case code. Do not reuse it for another owner.",
                      },
                      body: { type: "string" },
                      facts: {
                        type: "array",
                        items: {
                          type: "object",
                          properties: {
                            label: { type: "string" },
                            text: { type: "string" },
                          },
                        },
                      },
                      afterSending: {
                        type: "array",
                        items: { type: "string" },
                      },
                      links: {
                        type: "object",
                        properties: {
                          mailto: { type: "string" },
                          gmail: { type: "string" },
                          outlook: { type: "string" },
                        },
                      },
                      url: {
                        type: "string",
                        description:
                          "Shareable page with the details filled in",
                      },
                      note: { type: "string" },
                    },
                  },
                },
              },
            },
            "400": {
              description:
                "Unknown flow or state; the response lists valid values.",
            },
          },
        },
      },
    },
  };
}
