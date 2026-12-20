import type { Metadata } from "next";
import { Check } from "./check";

// 免费查验页：一张图是不是我们画的。谁都能用，不用账号。
export const metadata: Metadata = {
  title: "Was this picture made by WillingLink?",
  description:
    "Free check: see whether a picture was made by WillingLink's AI image generator.",
};

export default function VerifyPage() {
  return (
    <main className="mx-auto max-w-xl px-5 py-10 text-base leading-7">
      <h1 className="font-semibold text-2xl leading-tight">
        Was this picture made by WillingLink?
      </h1>
      <p className="mt-3">
        Every new picture made here carries a hidden mark that says it was made
        with AI. Choose a picture and we will look for that mark. It's free, and
        we don't keep your picture.
      </p>
      <Check />
      <p className="mt-10 text-sm leading-6 opacity-70">
        We can't recognize pictures made before December 20, 2026, or pictures
        that were cropped, flipped or redrawn. If we find no mark, the picture
        may still be AI-made. Developers can POST an image file as{" "}
        <code>image</code>, or JSON with a <code>url</code>, to{" "}
        <code>https://willinglink.com/api/stream/verify</code>.
      </p>
    </main>
  );
}
