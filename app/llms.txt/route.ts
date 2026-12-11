import { logOpen } from "@/app/open/log";
import { llmsTxt } from "@/lib/fretgone/open/markdown";

export const dynamic = "force-dynamic";

export function GET(request: Request) {
  logOpen("llms", request.headers.get("user-agent"), null, "llms.txt");
  return new Response(llmsTxt(), {
    headers: {
      "content-type": "text/plain; charset=utf-8",
      "cache-control": "public, max-age=3600",
    },
  });
}
