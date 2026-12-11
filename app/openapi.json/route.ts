import { openApi } from "@/lib/fretgone/open/openapi";

// 机器能读的接口说明书：GPT Actions、agent 框架照着它就能调 /api/open/draft。
export function GET() {
  return Response.json(openApi(), {
    headers: {
      "access-control-allow-origin": "*",
      "cache-control": "public, max-age=3600",
    },
  });
}
