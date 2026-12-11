import type { Metadata } from "next";
import { headers } from "next/headers";
import Link from "next/link";
import { FLOW_IDS, FLOWS, HOW_TO_USE, SITE } from "@/lib/fretgone/open/guides";
import { logOpen } from "./log";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "FretGone — free HOA letters for every state",
  description:
    "Ready-to-send letters for US homeowners: dispute an HOA fine, dispute account charges, get the manager to answer. All 50 states and DC. No sign-up.",
  alternates: {
    canonical: `${SITE}/open`,
    types: { "text/plain": `${SITE}/llms.txt` },
  },
};

export default async function OpenIndex() {
  logOpen("index", (await headers()).get("user-agent"), null, "index");
  return (
    <main className="mx-auto flex max-w-3xl flex-col gap-5 px-4 py-8 text-[15px] leading-relaxed">
      <h1 className="font-semibold text-2xl">
        Free HOA letters for every state
      </h1>
      <p>
        Each letter cites your state&apos;s law and goes out from your own
        email. No sign-up. Works the same whether you open it yourself or your
        AI assistant does.
      </p>
      <ul className="space-y-3">
        {FLOW_IDS.map((id) => (
          <li key={id}>
            <Link className="font-medium underline" href={`/open/${id}`}>
              {FLOWS[id].title}
            </Link>
            <p className="text-sm">{FLOWS[id].when}</p>
          </li>
        ))}
      </ul>
      <section>
        <h2 className="mb-2 font-semibold text-lg">How it works</h2>
        <ul className="list-disc space-y-1 pl-5 text-sm">
          {HOW_TO_USE.map((s) => (
            <li key={s}>{s}</li>
          ))}
        </ul>
        <p className="mt-2 text-sm">
          For AI assistants and tools:{" "}
          <a className="underline" href="/llms.txt">
            llms.txt
          </a>
          , Markdown (add <code>.md</code> to any letter page) and JSON (
          <code>/api/open/draft</code>).
        </p>
      </section>
    </main>
  );
}
