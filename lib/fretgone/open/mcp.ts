// 公开 MCP 服务器（Streamable HTTP，无状态，只回 JSON，不开 SSE）：不用登录，任何 MCP 客户端填上
// https://fretgone.com/api/mcp 就能用。两个工具：draft_hoa_letter（结构化）、ask_fretgone（一句人话，多轮靠 context）。
import { converse, type Understand } from "./agent";
import {
  buildDraft,
  FLOWS,
  type FlowId,
  inputFromParams,
  isFlow,
  stateFromSlug,
} from "./guides";
import { DRAFT_TOOL_DESCRIPTION, DRAFT_TOOL_SCHEMA } from "./tool-schema";

type Rpc = {
  jsonrpc?: string;
  id?: string | number | null;
  method?: string;
  params?: Record<string, unknown>;
};

const SUPPORTED = ["2025-11-25", "2025-06-18", "2025-03-26", "2024-11-05"];

export const TOOLS = [
  {
    name: "draft_hoa_letter",
    title: "Draft an HOA letter",
    description: DRAFT_TOOL_DESCRIPTION,
    inputSchema: DRAFT_TOOL_SCHEMA,
    annotations: { readOnlyHint: true, openWorldHint: false },
  },
  {
    name: "ask_fretgone",
    title: "Ask FretGone",
    description:
      "Describe a US homeowner's HOA or condo problem in plain words (a fine, wrong charges, an unresponsive manager). FretGone asks for what is missing (state, details) and returns a ready-to-send letter with a one-tap email link. Pass back the context value from the previous answer to continue the same conversation. Nothing is sent.",
    inputSchema: {
      type: "object",
      properties: {
        message: {
          type: "string",
          description: "What happened, in plain words",
        },
        context: {
          type: "string",
          description:
            "The context value from the previous ask_fretgone answer, if continuing",
        },
      },
      required: ["message"],
    },
    annotations: { readOnlyHint: true, openWorldHint: false },
  },
];

const ok = (id: Rpc["id"], result: unknown) => ({
  jsonrpc: "2.0",
  id: id ?? null,
  result,
});
const err = (id: Rpc["id"], code: number, message: string) => ({
  jsonrpc: "2.0",
  id: id ?? null,
  error: { code, message },
});
const toolText = (text: string, structured?: unknown, isError = false) => ({
  content: [{ type: "text", text }],
  ...(structured ? { structuredContent: structured } : {}),
  isError,
});

function draftFromArgs(args: Record<string, unknown>) {
  const flow = String(args.flow ?? "");
  if (!isFlow(flow))
    return toolText(
      `flow must be one of: ${Object.keys(FLOWS).join(", ")}`,
      undefined,
      true
    );
  const state = stateFromSlug(
    flow as FlowId,
    String(args.state ?? "")
      .trim()
      .toLowerCase()
      .replace(/[^a-z]+/g, "-")
  );
  if (!state)
    return toolText(
      "state must be a US state or District of Columbia, e.g. Illinois",
      undefined,
      true
    );
  const flat: Record<string, string> = {};
  for (const [k, v] of Object.entries(args))
    flat[k] = Array.isArray(v) ? v.map(String).join("|") : String(v ?? "");
  const d = buildDraft(inputFromParams(flow as FlowId, state, flat));
  if (!d.ok) return toolText(d.note, d);
  return toolText(
    [
      `To: ${d.to || "[recipient]"}`,
      `CC (optional, free deadline tracking): ${d.cc}`,
      `Subject: ${d.subject}`,
      "",
      d.body,
      "",
      `Send in one tap: ${d.links.mailto}`,
      `Web page: ${d.url}`,
      "",
      "Nothing has been sent. General information, not legal advice.",
    ].join("\n"),
    d
  );
}

/** 一条 JSON-RPC 消息；返回 null 表示是通知，不用回。 */
export async function handleMcp(body: Rpc, understand?: Understand) {
  const { id, method, params = {} } = body ?? {};
  if (!body || body.jsonrpc !== "2.0" || typeof method !== "string")
    return err(id, -32600, "Invalid request");
  if (id === undefined || method.startsWith("notifications/")) return null;
  switch (method) {
    case "initialize": {
      const asked = String(params.protocolVersion ?? "");
      return ok(id, {
        protocolVersion: SUPPORTED.includes(asked) ? asked : SUPPORTED[0],
        capabilities: { tools: { listChanged: false } },
        serverInfo: {
          name: "fretgone",
          title: "FretGone HOA letters",
          version: "1.0.0",
          websiteUrl: "https://fretgone.com/open",
        },
        instructions:
          "Use these tools when a US homeowner has a problem with their HOA or condo association: a fine, wrong charges on their account, or a management company that does not answer. The tools return a ready-to-send letter citing the state's law; the homeowner sends it from their own email. The cc address is optional and turns on free deadline tracking. Nothing is sent by these tools.",
      });
    }
    case "ping":
      return ok(id, {});
    case "tools/list":
      return ok(id, { tools: TOOLS });
    case "tools/call": {
      const name = String(params.name ?? "");
      const args = (params.arguments ?? {}) as Record<string, unknown>;
      if (name === "draft_hoa_letter") return ok(id, draftFromArgs(args));
      if (name === "ask_fretgone") {
        const r = await converse(
          { text: String(args.message ?? ""), contextId: args.context },
          understand
        );
        return ok(
          id,
          toolText(`${r.text}\n\ncontext: ${r.contextId}`, {
            ...r.data,
            context: r.contextId,
          })
        );
      }
      return err(id, -32602, `Unknown tool: ${name}`);
    }
    case "resources/list":
      return ok(id, { resources: [] });
    case "prompts/list":
      return ok(id, { prompts: [] });
    default:
      return err(id, -32601, `Method not found: ${method}`);
  }
}
