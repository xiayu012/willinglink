import type { Metadata } from "next";
import { TakedownForm } from "./form";

// 私密图删除申请页（TAKE IT DOWN Act）。谁都能打开，不用账号。
export const metadata: Metadata = {
  title: "Remove an intimate picture – WillingLink",
  description:
    "Ask us to remove an intimate picture of you that was shared without your consent, including one made with AI.",
  referrer: "no-referrer",
};

export default async function TakedownPage({
  searchParams,
}: {
  searchParams: Promise<{ id?: string | string[] }>;
}) {
  const { id } = await searchParams;
  const known =
    typeof id === "string" &&
    /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(id)
      ? id
      : null;
  return (
    <main className="mx-auto max-w-xl px-5 py-10 text-base leading-7">
      <h1 className="font-semibold text-2xl leading-tight">
        Remove an intimate picture of you
      </h1>
      <p className="mt-3">
        Use this form if a picture on WillingLink shows you, or someone you act
        for, nude or in a sexual way, and the person shown did not consent to
        it. It covers real pictures and pictures made with AI. You don't need an
        account.
      </p>
      <p className="mt-3">
        If we can tell which picture you mean, we take it down when you send the
        form. If we have to look for it, we remove it within 48 hours of your
        request. We also remove copies we know of.
      </p>
      <p className="mt-3">
        If the person shown is under 18, you can also contact the{" "}
        <a className="underline" href="https://report.cybertip.org">
          NCMEC CyberTipline
        </a>{" "}
        or call 1-800-843-5678.
      </p>
      <TakedownForm known={known} />
    </main>
  );
}
