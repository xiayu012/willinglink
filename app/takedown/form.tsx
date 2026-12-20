"use client";

import { type FormEvent, useState } from "react";

const field =
  "mt-1 block w-full rounded-md border border-current/30 bg-transparent px-3 py-2.5 text-base";

export function TakedownForm({ known }: { known: string | null }) {
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState("");
  const [done, setDone] = useState<{ code: string; hidden: boolean } | null>(
    null
  );

  const send = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    setBusy(true);
    setProblem("");
    const res = await fetch("/api/stream/takedown", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        ...(known ? { id: known } : {}),
        details: data.get("details") ?? "",
        name: data.get("name"),
        email: data.get("email"),
        relation: data.get("relation"),
        consent: data.get("consent") === "on",
        accurate: data.get("accurate") === "on",
      }),
    }).catch(() => null);
    setBusy(false);
    if (res?.ok) {
      setDone(await res.json());
      window.scrollTo(0, 0);
    } else {
      setProblem(
        res?.status === 400
          ? "Please check the form. We need your name, an email address, and the picture's address or a description of it."
          : "Your request was not sent. Please try again in a minute."
      );
    }
  };

  if (done) {
    return (
      <section className="mt-8 rounded-lg border p-5" role="status">
        <h2 className="font-semibold text-xl">
          {done.hidden
            ? "The picture has been taken down"
            : "We have your request"}
        </h2>
        <p className="mt-2">
          {done.hidden
            ? "Nobody can see it on WillingLink now. A person will review your request."
            : "A person will find the picture and remove it within 48 hours."}
        </p>
        <p className="mt-2">
          Your request number is <strong>{done.code}</strong>. Please save it.
        </p>
      </section>
    );
  }
  return (
    <form className="mt-8 space-y-5" onSubmit={send}>
      {known ? (
        <figure>
          {/* biome-ignore lint/performance/noImgElement: 一张小图，不走 next/image */}
          <img
            alt="The one you are asking us to remove"
            className="max-h-40 rounded"
            src={`/api/stream/img/${known}`}
          />
          <figcaption className="text-sm opacity-70">
            The picture you are asking us to remove
          </figcaption>
        </figure>
      ) : null}
      <label className="block">
        {known
          ? "Anything we should know (optional)"
          : "Which picture? Paste its address, or describe it and say where you saw it."}
        <textarea
          className={field}
          maxLength={2000}
          minLength={known ? undefined : 10}
          name="details"
          required={!known}
          rows={4}
        />
      </label>
      <fieldset>
        <legend>Who is shown in the picture?</legend>
        <label className="mt-1 flex min-h-11 items-center gap-3">
          <input
            defaultChecked
            className="size-5"
            name="relation"
            type="radio"
            value="me"
          />
          Me
        </label>
        <label className="flex min-h-11 items-center gap-3">
          <input
            className="size-5"
            name="relation"
            type="radio"
            value="agent"
          />
          Someone who authorized me to act for them
        </label>
      </fieldset>
      <label className="block">
        Email address, so we can reach you
        <input
          autoComplete="email"
          className={field}
          maxLength={254}
          name="email"
          required
          type="email"
        />
      </label>
      <label className="flex gap-3">
        <input
          className="mt-1 size-5 shrink-0"
          name="consent"
          required
          type="checkbox"
        />
        I believe in good faith that this picture was shared without the consent
        of the person shown.
      </label>
      <label className="flex gap-3">
        <input
          className="mt-1 size-5 shrink-0"
          name="accurate"
          required
          type="checkbox"
        />
        What I wrote here is accurate.
      </label>
      <label className="block">
        Your full name, which counts as your signature
        <input
          autoComplete="name"
          className={field}
          maxLength={120}
          minLength={2}
          name="name"
          required
        />
      </label>
      <button
        className="min-h-12 w-full rounded-full bg-foreground px-6 font-semibold text-background disabled:opacity-50"
        disabled={busy}
        type="submit"
      >
        {busy ? "Sending…" : "Send removal request"}
      </button>
      <p className="text-red-600" role="alert">
        {problem}
      </p>
    </form>
  );
}
