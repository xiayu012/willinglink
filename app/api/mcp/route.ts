import { after } from "next/server";
import { logIntake, rpcText } from "@/lib/fretgone/intake";
import { logOpen } from "@/app/open/log";
import { handleMcp } from "@/lib/fretgone/open/mcp";

// 公开 MCP 服务器入口：https://fretgone.com/api/mcp（Streamable HTTP，无状态，只回 JSON）。
export const dynamic = "force-dynamic";

const CORS = {
  "access-control-allow-origin": "*",
  "access-control-allow-headers":
    "content-type, mcp-protocol-version, mcp-session-id, accept",
  "access-control-expose-headers": "mcp-protocol-version",
  "cache-control": "no-store",
};

export function OPTIONS() {
  return new Response(null, {
    status: 204,
    headers: {
      ...CORS,
      "access-control-allow-methods": "GET, POST, DELETE, OPTIONS",
    },
  });
}

// 不开服务器推送的 SSE 流（规范允许回 405）。
export function GET() {
  return new Response(
    "This MCP server answers POST requests only. Instructions: https://fretgone.com/llms.txt",
    { status: 405, headers: { ...CORS, allow: "POST" } }
  );
}

export function DELETE() {
  return new Response(null, {
    status: 405,
    headers: { ...CORS, allow: "POST" },
  });
}

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json(
      {
        jsonrpc: "2.0",
        id: null,
        error: { code: -32700, message: "Parse error" },
      },
      { status: 400, headers: CORS }
    );
  }
  after(() => logIntake({ channel: "mcp", text: rpcText(body) }));
  const batch = Array.isArray(body) ? body : [body];
  const replies = (await Promise.all(batch.map((m) => handleMcp(m)))).filter(
    Boolean
  );
  const first = batch[0] as { method?: string; params?: { name?: string } };
  logOpen(
    "mcp",
    request.headers.get("user-agent"),
    null,
    `${first?.method ?? "-"} ${first?.params?.name ?? ""}`.trim()
  );
  if (!replies.length)
    return new Response(null, { status: 202, headers: CORS });
  return Response.json(Array.isArray(body) ? replies : replies[0], {
    headers: CORS,
  });
}
