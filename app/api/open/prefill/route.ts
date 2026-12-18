import { clean, formById, geminiExtract, stating } from "@/lib/fretgone/open/form-chat";

// 搜索框里挑好的功能打开时，把用户原话里能认出的事实交给功能页自动填（2026-12-18 jimmy：不要让用户把说过的话再填一遍）。
// 公开、无登录、不存任何东西。只用该功能自己的字段表抽取，名字、地址等要原样出现在用户的话里才算数（和聊天同一条规矩）；
// 「自己写信」直接把原话当作情况。抽不出来就返回空，页面照旧让用户自己填。
export const dynamic = "force-dynamic";
export const maxDuration = 30;

export async function POST(request: Request) {
  let body: { feature?: unknown; text?: unknown };
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Bad request" }, { status: 400 });
  }
  const text = typeof body.text === "string" ? body.text.trim().slice(0, 3000) : "";
  const id = typeof body.feature === "string" ? body.feature : "";
  if (!text || !id) return Response.json({ values: {} });
  const form = formById(id);
  if (!form) return Response.json({ values: {} });
  const got = (await geminiExtract(form, text, {})) ?? {};
  const kept = stating(form, clean(form, got as Record<string, unknown>), text);
  // 「自己写信」：用户原话本身就是“情况”，再加上能认出的收信人、州、姓名、地址、协会名。
  if (id === "free-letter") kept.situation = text;
  // 页面的填写项都是字符串：布尔、列表这类结构化答案不在这里处理。
  const values = Object.fromEntries(Object.entries(kept).filter(([, v]) => typeof v === "string" && v.trim()).map(([k, v]) => [k, (v as string).slice(0, 600)]));
  return Response.json({ values }, { headers: { "cache-control": "no-store" } });
}
