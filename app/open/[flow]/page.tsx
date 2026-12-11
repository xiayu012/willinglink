import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { FLOWS, isFlow, SITE, stateSlug } from "@/lib/fretgone/open/guides";

type Props = { params: Promise<{ flow: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { flow } = await params;
  if (!isFlow(flow)) return {};
  return {
    title: `${FLOWS[flow].title} — free letter for every state`,
    description: FLOWS[flow].when,
    alternates: {
      canonical: `${SITE}/open/${flow}`,
      types: { "text/markdown": `${SITE}/open/${flow}.md` },
    },
  };
}

export default async function FlowPage({ params }: Props) {
  const { flow } = await params;
  if (!isFlow(flow)) notFound();
  const f = FLOWS[flow];
  return (
    <main className="mx-auto flex max-w-3xl flex-col gap-4 px-4 py-8 text-[15px] leading-relaxed">
      <nav className="text-sm text-muted-foreground">
        <Link className="underline" href="/open">
          FretGone letters
        </Link>{" "}
        ·{" "}
        <a className="underline" href={`/open/${flow}.md`}>
          Markdown
        </a>
      </nav>
      <h1 className="font-semibold text-2xl">{f.title}</h1>
      <p>{f.when}</p>
      <p>
        Pick your state. Each page has the state&apos;s rules and a letter you
        send from your own email.
      </p>
      <ul className="grid grid-cols-2 gap-1 sm:grid-cols-3">
        {f.states.map((s) => (
          <li key={s}>
            <Link className="underline" href={`/open/${flow}/${stateSlug(s)}`}>
              {s}
            </Link>
          </li>
        ))}
      </ul>
    </main>
  );
}
