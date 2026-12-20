"use client";

import { type FormEvent, useState } from "react";
import type { Provenance } from "@/lib/stream/mark";

/** 服务器一次最多收 4.5MB。更大的先在浏览器里缩小：文件说明会丢，画面里的标记还在。 */
async function small(file: File): Promise<Blob> {
  if (file.size < 4_000_000) {
    return file;
  }
  const image = await createImageBitmap(file);
  const scale = Math.min(1, 1600 / Math.max(image.width, image.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(image.width * scale);
  canvas.height = Math.round(image.height * scale);
  canvas.getContext("2d")?.drawImage(image, 0, 0, canvas.width, canvas.height);
  return await new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject()), "image/jpeg", 0.92)
  );
}

export function Check() {
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState("");
  const [answer, setAnswer] = useState<Provenance | null>(null);
  const [thanked, setThanked] = useState(false);

  const ask = async (make: () => Promise<RequestInit>) => {
    setBusy(true);
    setProblem("");
    setAnswer(null);
    setThanked(false);
    try {
      const res = await fetch("/api/stream/verify", {
        method: "POST",
        ...(await make()),
      });
      const body = await res.json();
      if (res.ok) {
        setAnswer(body);
      } else {
        setProblem(body.error);
      }
    } catch {
      setProblem("We couldn't check that picture. Try another file.");
    }
    setBusy(false);
  };
  const send = (body: object): RequestInit => ({
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
  const rate = (right: boolean) => {
    setThanked(true);
    fetch("/api/stream/verify", {
      method: "POST",
      ...send({ id: answer?.id ?? "", right }),
    }).catch(() => null);
  };

  return (
    <div className="mt-6">
      <label className="flex min-h-12 w-full cursor-pointer items-center justify-center rounded-full bg-foreground px-6 font-semibold text-background focus-within:outline-2 focus-within:outline-offset-2">
        {busy ? "Checking…" : "Choose a picture"}
        <input
          accept="image/*"
          className="sr-only"
          disabled={busy}
          onChange={(event) => {
            const file = event.target.files?.[0];
            event.target.value = "";
            if (file) {
              ask(async () => {
                const form = new FormData();
                form.append("image", await small(file));
                return { body: form };
              });
            }
          }}
          type="file"
        />
      </label>
      <form
        className="mt-4 flex items-end gap-2"
        onSubmit={(event: FormEvent<HTMLFormElement>) => {
          event.preventDefault();
          const url = new FormData(event.currentTarget).get("url");
          ask(async () => send({ url }));
        }}
      >
        <label className="grow">
          Or paste a picture's web address
          <input
            className="mt-1 block w-full rounded-md border border-current/30 bg-transparent px-3 py-2.5"
            name="url"
            placeholder="https://"
            required
            type="url"
          />
        </label>
        <button
          className="min-h-12 rounded-md border px-5 disabled:opacity-50"
          disabled={busy}
          type="submit"
        >
          Check
        </button>
      </form>
      <div aria-live="polite">
        {problem ? <p className="mt-6 text-red-600">{problem}</p> : null}
        {answer ? (
          <section className="mt-6 rounded-lg border p-5">
            <h2 className="font-semibold text-xl">
              {answer.ours
                ? "Yes. Our AI made this picture."
                : "We found no WillingLink mark."}
            </h2>
            {answer.ours ? (
              <dl className="mt-3 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1">
                {[
                  ["Made by", answer.provider],
                  ["System", `${answer.system}, version ${answer.version}`],
                  ["Created", new Date(answer.created_at ?? "").toLocaleString()],
                  ["Picture number", answer.id],
                ].map(([name, value]) => (
                  <div className="contents" key={name}>
                    <dt className="opacity-70">{name}</dt>
                    <dd className="break-words">{value}</dd>
                  </div>
                ))}
              </dl>
            ) : (
              <p className="mt-2">
                It may be someone else's picture, or one of ours that was cropped
                or made before we added marks.
              </p>
            )}
            {thanked ? (
              <p className="mt-4">Thank you.</p>
            ) : (
              <p className="mt-4 flex flex-wrap items-center gap-2">
                Is this right?
                {[true, false].map((right) => (
                  <button
                    className="min-h-11 rounded-full border px-5"
                    key={String(right)}
                    onClick={() => rate(right)}
                    type="button"
                  >
                    {right ? "Yes" : "No"}
                  </button>
                ))}
              </p>
            )}
          </section>
        ) : null}
      </div>
    </div>
  );
}
