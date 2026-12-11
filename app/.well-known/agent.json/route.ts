import { agentCard } from "@/lib/fretgone/open/agent";

// A2A agent card（v1.0 路径 agent-card.json；v0.3 之前的旧路径 agent.json 也给同一份）。
export function GET() {
  return Response.json(agentCard(), {
    headers: {
      "access-control-allow-origin": "*",
      "cache-control": "public, max-age=3600",
    },
  });
}
