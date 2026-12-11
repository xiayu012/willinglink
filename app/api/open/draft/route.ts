import {
  buildDraft,
  FLOW_IDS,
  inputFromParams,
  isFlow,
  stateFromSlug,
  stateSlug,
  FLOWS,
} from "@/lib/fretgone/open/guides";
import { logOpen } from "@/app/open/log";

// 公开 JSON：GET，没有鉴权、没有副作用（不发信、不入库个案），任何 AI / 程序都能直接调。
// 返回 to / cc / subject / body / mailto 等，跟 HTML 页面同源。
export const dynamic = "force-dynamic";

const CORS = {
  "access-control-allow-origin": "*",
  "cache-control": "no-store",
};

export function OPTIONS() {
  return new Response(null, {
    status: 204,
    headers: {
      ...CORS,
      "access-control-allow-methods": "GET, OPTIONS",
      "access-control-allow-headers": "content-type",
    },
  });
}

export function GET(request: Request) {
  const url = new URL(request.url);
  const flow = url.searchParams.get("flow") ?? "";
  if (!isFlow(flow)) {
    return Response.json(
      {
        error: "flow must be one of",
        flows: FLOW_IDS.map((id) => ({
          id,
          title: FLOWS[id].title,
          when: FLOWS[id].when,
        })),
      },
      { status: 400, headers: CORS }
    );
  }
  const state = stateFromSlug(flow, url.searchParams.get("state") ?? "");
  if (!state) {
    return Response.json(
      {
        error: "state must be a US state or District of Columbia",
        states: FLOWS[flow].states.map(stateSlug),
      },
      { status: 400, headers: CORS }
    );
  }
  const d = buildDraft(inputFromParams(flow, state, url.searchParams));
  logOpen(
    "json",
    request.headers.get("user-agent"),
    d.ok ? d.reference : null,
    `${flow} ${state} ${d.kind}`
  );
  return Response.json(
    {
      ...d,
      note: d.ok
        ? "Nothing has been sent. The homeowner sends this from their own email. The cc is optional: it turns on free deadline tracking by FretGone. General information, not legal advice."
        : undefined,
    },
    { headers: CORS }
  );
}
