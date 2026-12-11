// draft_hoa_letter 工具的输入说明：WebMCP（浏览器里）、MCP（/api/mcp）共用。不引任何东西，前端也能用。
export const DRAFT_TOOL_DESCRIPTION =
  "Write a ready-to-send letter for a US homeowner dealing with their HOA or condo association, using the state's law. flow: fine-dispute (contest a fine), account-dispute (wrong fees, misapplied payments, chargebacks, collections), owner-request (management company does not answer). Returns to, cc, subject, body and mailto / Gmail / Outlook links. Nothing is sent; the homeowner sends it. The cc address is optional free deadline tracking.";

export const DRAFT_TOOL_SCHEMA = {
  type: "object",
  properties: {
    flow: {
      type: "string",
      enum: ["fine-dispute", "account-dispute", "owner-request"],
    },
    state: {
      type: "string",
      description: "US state or District of Columbia, e.g. Illinois",
    },
    kind: { type: "string", enum: ["hoa", "condo"] },
    to: { type: "string", description: "Recipient email(s), comma-separated" },
    hoa: { type: "string", description: "Association name" },
    name: { type: "string", description: "Homeowner's name" },
    home: { type: "string", description: "Homeowner's address and unit" },
    fines: {
      type: "array",
      items: { type: "string" },
      description: "fine-dispute: each fine with amount, date, reason",
    },
    problems: {
      type: "array",
      items: {
        type: "string",
        enum: ["misapplied", "fees", "chargeback", "plan", "collection"],
      },
      description: "account-dispute: what is wrong",
    },
    details: {
      type: "string",
      description: "account-dispute: amounts and dates",
    },
    request: {
      type: "string",
      description: "owner-request: what the owner needs and by when",
    },
    phone: {
      type: "string",
      description: "owner-request: management office phone",
    },
  },
  required: ["flow", "state"],
} as const;
