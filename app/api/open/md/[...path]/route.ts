import { logOpen } from "@/app/open/log";
import {
  buildDraft,
  inputFromParams,
  isFlow,
  stateFromSlug,
} from "@/lib/fretgone/open/guides";
import { draftMarkdown, flowMarkdown } from "@/lib/fretgone/open/markdown";

// /open/{flow}.md 和 /open/{flow}/{state}.md 由 proxy.ts 改写到 /api/open/md/{flow}[/{state}]（Markdown 版，给 AI 抓取）。
export const dynamic = "force-dynamic";

const md = (text: string, status = 200) =>
  new Response(text, {
    status,
    headers: {
      "content-type": "text/markdown; charset=utf-8",
      "cache-control": "no-store",
      "access-control-allow-origin": "*",
    },
  });

export async function GET(
  request: Request,
  { params }: { params: Promise<{ path: string[] }> }
) {
  const url = new URL(request.url);
  const [flow = "", slug] = (await params).path;
  if (!isFlow(flow))
    return md("# Not found\n\nSee https://fretgone.com/llms.txt", 404);
  if (!slug) {
    logOpen("md", request.headers.get("user-agent"), null, flow);
    return md(flowMarkdown(flow));
  }
  const state = stateFromSlug(flow, slug);
  if (!state) return md(flowMarkdown(flow), 404);
  const d = buildDraft(inputFromParams(flow, state, url.searchParams));
  logOpen(
    "md",
    request.headers.get("user-agent"),
    d.ok ? d.reference : null,
    `${flow} ${state} ${d.kind}`
  );
  return md(draftMarkdown(d));
}
