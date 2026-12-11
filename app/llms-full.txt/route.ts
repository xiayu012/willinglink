import { logOpen } from "@/app/open/log";
import { llmsFullTxt } from "@/lib/fretgone/open/markdown";

// 所有州、所有信一次给全（空白版本，方括号待填），AI 不用一页页点。
export const dynamic = "force-dynamic";

export function GET(request: Request) {
  logOpen("llms", request.headers.get("user-agent"), null, "llms-full.txt");
  return new Response(llmsFullTxt(), {
    headers: {
      "content-type": "text/plain; charset=utf-8",
      "cache-control": "no-store",
    },
  });
}
