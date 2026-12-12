import { after } from "next/server";
import { logIntake, rpcText } from "@/lib/fretgone/intake";
import { logOpen } from "@/app/open/log";
import { handleRpc, rpcError } from "@/lib/fretgone/open/a2a";
import { agentCard } from "@/lib/fretgone/open/agent";

// A2A 代理入口（agent card 在 /.well-known/agent-card.json）。公开、无鉴权、不存任何人的信息。
export const dynamic = "force-dynamic";

const CORS = {
  "access-control-allow-origin": "*",
  "access-control-allow-headers": "content-type, a2a-version, a2a-extensions",
  "cache-control": "no-store",
};

export function OPTIONS() {
  return new Response(null, {
    status: 204,
    headers: { ...CORS, "access-control-allow-methods": "GET, POST, OPTIONS" },
  });
}

export function GET() {
  return Response.json(agentCard(), { headers: CORS });
}

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json(rpcError(null, -32700, "Parse error"), {
      headers: CORS,
    });
  }
  after(() => logIntake({ channel: "a2a", text: rpcText(body) }));
  const { reply, known } = await handleRpc(
    body as Parameters<typeof handleRpc>[0],
    request.headers.get("a2a-version")
  );
  logOpen(
    "a2a",
    request.headers.get("user-agent"),
    null,
    `${known?.flow ?? "-"} ${known?.state ?? "-"}`
  );
  return Response.json(reply, {
    headers: {
      ...CORS,
      "a2a-version":
        request.headers.get("a2a-version") === "1.0" ? "1.0" : "0.3",
    },
  });
}
