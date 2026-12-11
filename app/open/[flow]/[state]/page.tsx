import type { Metadata } from "next";
import { headers } from "next/headers";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  buildDraft,
  factsHeading,
  FLOWS,
  HOW_TO_USE,
  inputFromParams,
  isFlow,
  prefillHelp,
  problemLabels,
  SITE,
  stateFromSlug,
  stateSlug,
} from "@/lib/fretgone/open/guides";
import { logOpen } from "../../log";
import { CopyButton, FillForm } from "../../open-client";

// 每次打开都生成新的个案编号，所以不能缓存（缓存会让不同业主拿到同一个编号）。
export const dynamic = "force-dynamic";

type Props = {
  params: Promise<{ flow: string; state: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { flow, state: slug } = await params;
  if (!isFlow(flow)) return {};
  const state = stateFromSlug(flow, slug);
  if (!state) return {};
  const title = `${FLOWS[flow].title} in ${state} — free letter`;
  return {
    title,
    description: `${FLOWS[flow].when} ${state} rules and a ready-to-send letter. Free, no sign-up.`,
    alternates: {
      canonical: `${SITE}/open/${flow}/${stateSlug(state)}`,
      types: { "text/markdown": `${SITE}/open/${flow}/${stateSlug(state)}.md` },
    },
  };
}

export default async function GuidePage({ params, searchParams }: Props) {
  const { flow, state: slug } = await params;
  if (!isFlow(flow)) notFound();
  const state = stateFromSlug(flow, slug);
  if (!state) notFound();
  const input = inputFromParams(flow, state, await searchParams);
  const d = buildDraft(input);
  logOpen(
    "page",
    (await headers()).get("user-agent"),
    d.ok ? d.reference : null,
    `${flow} ${state} ${d.kind}`
  );
  const meta = FLOWS[flow];
  const base = `/open/${flow}/${stateSlug(state)}`;

  // 结构化数据（schema.org HowTo）：让搜索引擎和 AI 搜索认出"这是一份给某州业主的办事指南"。
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "HowTo",
    name: `${meta.title} in ${state}`,
    description: meta.when,
    inLanguage: "en-US",
    isAccessibleForFree: true,
    url: `${SITE}${base}`,
    about: { "@type": "AdministrativeArea", name: state },
    publisher: {
      "@type": "Organization",
      name: "FretGone",
      url: SITE,
      email: "contact@fretgone.com",
    },
    step: [
      {
        "@type": "HowToStep",
        name: "Fill in the letter",
        text: "Add your name, address, association name and the details in the brackets.",
      },
      {
        "@type": "HowToStep",
        name: "Send it from your own email",
        text: `Send it to ${meta.recipient}. Copy contact@fretgone.com if you want free deadline tracking.`,
      },
      ...(d.ok
        ? d.afterSending.map((text, n) => ({
            "@type": "HowToStep",
            name: n ? "Next step" : "After it is sent",
            text,
          }))
        : []),
    ],
  };

  return (
    <main className="mx-auto flex max-w-3xl flex-col gap-5 px-4 py-8 text-[15px] leading-relaxed">
      <script
        type="application/ld+json"
        // biome-ignore lint/security/noDangerouslySetInnerHtml: JSON-LD 只来自我们自己的数据
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c"),
        }}
      />
      <nav className="text-sm text-muted-foreground">
        <Link className="underline" href="/open">
          FretGone letters
        </Link>{" "}
        ·{" "}
        <Link className="underline" href={`/open/${flow}`}>
          {meta.title}
        </Link>{" "}
        ·{" "}
        <a className="underline" href={`${base}.md`}>
          Markdown
        </a>
      </nav>
      <h1 className="font-semibold text-2xl">
        {meta.title} in {state}
        {d.kindChoice ? ` (${d.kind === "condo" ? "condo" : "HOA"})` : ""}
      </h1>
      <p>{meta.when}</p>
      {d.kindChoice && (
        <p className="text-sm">
          {state} has separate rules for condos and HOAs:{" "}
          <Link
            className={d.kind === "hoa" ? "font-semibold" : "underline"}
            href={base}
          >
            HOA (houses, townhomes)
          </Link>{" "}
          ·{" "}
          <Link
            className={d.kind === "condo" ? "font-semibold" : "underline"}
            href={`${base}?kind=condo`}
          >
            Condo
          </Link>
        </p>
      )}

      {!d.ok && <p className="rounded-md border p-4">{d.note}</p>}

      {d.ok && (
        <>
          <section>
            <h2 className="mb-2 font-semibold text-lg">The email</h2>
            <dl className="grid grid-cols-[6rem_1fr] gap-x-3 gap-y-1 text-sm">
              <dt className="font-medium">To</dt>
              <dd>{d.to || `[${meta.recipient}]`}</dd>
              <dt className="font-medium">CC</dt>
              <dd>
                {d.cc}{" "}
                <span className="text-muted-foreground">
                  (optional: free deadline tracking)
                </span>
              </dd>
              <dt className="font-medium">Subject</dt>
              <dd className="break-all">{d.subject}</dd>
            </dl>
            <pre className="mt-3 whitespace-pre-wrap rounded-md border bg-muted/40 p-4 font-sans text-sm">
              {d.body}
            </pre>
            <div className="mt-3 flex flex-wrap gap-2">
              <a
                className="rounded-md bg-foreground px-4 py-2 text-background"
                href={d.links.mailto}
              >
                Open in email app
              </a>
              <a
                className="rounded-md border px-4 py-2"
                href={d.links.gmail}
                target="_blank"
                rel="noopener noreferrer"
              >
                Gmail
              </a>
              <a
                className="rounded-md border px-4 py-2"
                href={d.links.outlook}
                target="_blank"
                rel="noopener noreferrer"
              >
                Outlook
              </a>
              <CopyButton text={d.body} />
            </div>
          </section>

          {d.extra && (
            <section>
              <h2 className="mb-2 font-semibold text-lg">{d.extra.title}</h2>
              <p className="text-sm">
                Send this one separately, straight to the collector. It does not
                need to copy FretGone.
              </p>
              <pre className="mt-3 whitespace-pre-wrap rounded-md border bg-muted/40 p-4 font-sans text-sm">
                {d.extra.body}
              </pre>
              <a
                className="mt-3 inline-block rounded-md border px-4 py-2"
                href={d.extra.links.mailto}
              >
                Open in email app
              </a>
            </section>
          )}

          <section>
            <h2 className="mb-2 font-semibold text-lg">After it is sent</h2>
            <p className="mb-1 text-sm text-muted-foreground">
              Only if {d.cc} is copied:
            </p>
            <ul className="list-disc space-y-1 pl-5">
              {d.afterSending.map((s) => (
                <li key={s}>{s}</li>
              ))}
            </ul>
          </section>
        </>
      )}

      <FillForm
        flow={flow}
        state={state}
        stateSlug={stateSlug(state)}
        kindChoice={d.kindChoice}
        input={input}
        problems={problemLabels()}
        disabled={!d.ok}
      />

      {d.ok && (
        <section>
          <h2 className="mb-2 font-semibold text-lg">{factsHeading(flow)}</h2>
          <ul className="list-disc space-y-1 pl-5">
            {d.facts.map((f) => (
              <li key={f.text}>
                {f.label && <strong>{f.label}: </strong>}
                {f.text}
              </li>
            ))}
          </ul>
        </section>
      )}

      <section>
        <h2 className="mb-2 font-semibold text-lg">How to use this page</h2>
        <ul className="list-disc space-y-1 pl-5 text-sm">
          {HOW_TO_USE.map((s) => (
            <li key={s}>{s}</li>
          ))}
        </ul>
        <p className="mt-3 text-sm">
          Prefill link: <code className="break-all">{d.url}</code>
        </p>
        <ul className="mt-1 list-disc pl-5 text-sm">
          {prefillHelp(flow).map((p) => (
            <li key={p.param}>
              <code>{p.param}</code>: {p.meaning}
            </li>
          ))}
        </ul>
        <p className="mt-2 text-sm">
          Same content as{" "}
          <a className="underline" href={`${base}.md`}>
            Markdown
          </a>{" "}
          or{" "}
          <a
            className="underline"
            href={`/api/open/draft?flow=${flow}&state=${stateSlug(state)}`}
          >
            JSON
          </a>
          .
        </p>
      </section>
    </main>
  );
}
