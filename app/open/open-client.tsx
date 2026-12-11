"use client";

import { useEffect, useRef, useState } from "react";
import type { DraftInput, FlowId, ProblemId } from "@/lib/fretgone/open/guides";

export function CopyButton({ text }: { text: string }) {
  const [done, setDone] = useState(false);
  return (
    <button
      className="rounded-md border px-4 py-2"
      type="button"
      onClick={() =>
        navigator.clipboard?.writeText(text).then(
          () => setDone(true),
          () => {}
        )
      }
    >
      {done ? "Copied" : "Copy letter"}
    </button>
  );
}

type AgentSubmit = SubmitEvent & {
  agentInvoked?: boolean;
  respondWith?: (p: Promise<unknown>) => void;
};

// "填上你的信息"表格：人用就是 GET 回同一页、信里的方括号被填好；
// 同时是 WebMCP 的声明式工具（toolname / tooldescription）：AI 浏览器打开这页就能直接调用，
// 由 AI 发起的提交不跳页，直接把写好的信（JSON）交回给 AI。
export function FillForm({
  flow,
  state,
  stateSlug,
  kindChoice,
  input,
  problems,
  disabled,
}: {
  flow: FlowId;
  state: string;
  stateSlug: string;
  kindChoice: boolean;
  input: DraftInput;
  problems: [ProblemId, string][];
  disabled: boolean;
}) {
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => {
    const form = ref.current;
    if (!form) return;
    const onSubmit = (ev: Event) => {
      const e = ev as AgentSubmit;
      if (!e.agentInvoked || !e.respondWith) return;
      e.preventDefault();
      const q = new URLSearchParams({ flow, state: stateSlug });
      const data = new FormData(form);
      const picked = data.getAll("problem").map(String);
      for (const [k, v] of data.entries())
        if (k !== "problem" && String(v).trim()) q.set(k, String(v));
      if (picked.length) q.set("problems", picked.join("|"));
      e.respondWith(fetch(`/api/open/draft?${q}`).then((r) => r.json()));
    };
    form.addEventListener("submit", onSubmit);
    return () => form.removeEventListener("submit", onSubmit);
  }, [flow, stateSlug]);

  if (disabled) return null;
  const field = "w-full rounded-md border bg-background px-3 py-2";
  const toolProps = {
    toolname: "fill_hoa_letter",
    tooldescription: `Fill in the ${state} letter on this page with the homeowner's details and return the finished email (to, cc, subject, body, mailto link). Nothing is sent; the homeowner sends it from their own email.`,
  } as Record<string, string>;
  return (
    <section>
      <h2 className="mb-2 font-semibold text-lg">Fill in your details</h2>
      <form
        ref={ref}
        method="get"
        action={`/open/${flow}/${stateSlug}`}
        className="grid gap-3 text-sm"
        {...toolProps}
      >
        {kindChoice && (
          <label className="grid gap-1">
            Type of community
            <select name="kind" defaultValue={input.kind} className={field}>
              <option value="hoa">HOA (houses or townhomes)</option>
              <option value="condo">Condo</option>
            </select>
          </label>
        )}
        <label className="grid gap-1">
          {flow === "owner-request"
            ? "Management company email"
            : "Board or manager email"}
          <input
            name="to"
            type="email"
            defaultValue={input.to}
            className={field}
          />
        </label>
        <label className="grid gap-1">
          HOA or condo association name
          <input name="hoa" defaultValue={input.hoaName} className={field} />
        </label>
        <label className="grid gap-1">
          Your name
          <input name="name" defaultValue={input.name} className={field} />
        </label>
        <label className="grid gap-1">
          Your address and unit
          <input name="home" defaultValue={input.home} className={field} />
        </label>
        {flow === "fine-dispute" && (
          <label className="grid gap-1">
            Fines (one per line: amount, date, reason)
            <textarea
              name="fines"
              rows={3}
              defaultValue={input.fines?.join("\n")}
              className={field}
              {...({
                toolparamdescription:
                  "Each fine with amount, date and reason, one per line.",
              } as Record<string, string>)}
            />
          </label>
        )}
        {flow === "account-dispute" && (
          <>
            <fieldset className="grid gap-1">
              <legend className="mb-1">What is wrong</legend>
              {problems.map(([id, label]) => (
                <label key={id} className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    name="problem"
                    value={id}
                    defaultChecked={input.problems?.includes(id)}
                  />{" "}
                  {label}
                </label>
              ))}
            </fieldset>
            <label className="grid gap-1">
              Details (amounts and dates)
              <textarea
                name="details"
                rows={3}
                defaultValue={input.details}
                className={field}
              />
            </label>
          </>
        )}
        {flow === "owner-request" && (
          <>
            <label className="grid gap-1">
              Your request (one sentence: what you need, and by when)
              <input
                name="request"
                defaultValue={input.request}
                className={field}
              />
            </label>
            <label className="grid gap-1">
              Management office phone
              <input
                name="phone"
                type="tel"
                defaultValue={input.phone}
                className={field}
              />
            </label>
          </>
        )}
        <button
          type="submit"
          className="justify-self-start rounded-md bg-foreground px-4 py-2 text-background"
        >
          Fill in the letter
        </button>
      </form>
    </section>
  );
}

type ModelContext = {
  registerTool: (
    tool: {
      name: string;
      description: string;
      inputSchema: object;
      annotations?: Record<string, boolean>;
      execute: (input: Record<string, unknown>) => Promise<unknown>;
    },
    options?: { signal?: AbortSignal }
  ) => Promise<void> | void;
};

// WebMCP 命令式工具：任何 /open 页面一打开，AI 浏览器（ChatGPT 桌面版内置浏览器、开了实验开关的 Chrome）
// 就能看到 draft_hoa_letter，不用装连接器。只读：返回写好的信，不发任何东西。
export function WebTools() {
  useEffect(() => {
    const mc = (document as unknown as { modelContext?: ModelContext })
      .modelContext;
    if (!mc?.registerTool) return;
    const ctl = new AbortController();
    Promise.resolve(
      mc.registerTool(
        {
          name: "draft_hoa_letter",
          description:
            "Write a ready-to-send letter for a US homeowner dealing with their HOA or condo association, using the state's law. flow: fine-dispute (contest a fine), account-dispute (wrong fees, misapplied payments, chargebacks, collections), owner-request (management company does not answer). Returns to, cc, subject, body and mailto / Gmail / Outlook links. Nothing is sent; the homeowner sends it. The cc address is optional free deadline tracking.",
          inputSchema: {
            type: "object",
            properties: {
              flow: {
                type: "string",
                enum: ["fine-dispute", "account-dispute", "owner-request"],
              },
              state: {
                type: "string",
                description: "US state or District of Columbia, e.g. Illinois",
              },
              kind: { type: "string", enum: ["hoa", "condo"] },
              to: {
                type: "string",
                description: "Recipient email(s), comma-separated",
              },
              hoa: { type: "string", description: "Association name" },
              name: { type: "string", description: "Homeowner's name" },
              home: {
                type: "string",
                description: "Homeowner's address and unit",
              },
              fines: {
                type: "array",
                items: { type: "string" },
                description:
                  "fine-dispute: each fine with amount, date, reason",
              },
              problems: {
                type: "array",
                items: {
                  type: "string",
                  enum: [
                    "misapplied",
                    "fees",
                    "chargeback",
                    "plan",
                    "collection",
                  ],
                },
                description: "account-dispute: what is wrong",
              },
              details: {
                type: "string",
                description: "account-dispute: amounts and dates",
              },
              request: {
                type: "string",
                description: "owner-request: what the owner needs and by when",
              },
              phone: {
                type: "string",
                description: "owner-request: management office phone",
              },
            },
            required: ["flow", "state"],
          },
          annotations: { readOnlyHint: true },
          execute: async (raw) => {
            const q = new URLSearchParams();
            for (const [k, v] of Object.entries(raw ?? {})) {
              if (Array.isArray(v)) q.set(k, v.map(String).join("|"));
              else if (v != null && String(v).trim()) q.set(k, String(v));
            }
            try {
              const r = await fetch(`/api/open/draft?${q}`);
              return await r.json();
            } catch {
              return { error: "Could not reach fretgone.com. Try again." };
            }
          },
        },
        { signal: ctl.signal }
      )
    ).catch(() => {});
    return () => ctl.abort();
  }, []);
  return null;
}
