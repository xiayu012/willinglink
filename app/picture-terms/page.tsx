import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { payingEveryone } from "@/lib/stream/credit/open";
import {
  CREATOR_FEE,
  dollars,
  GIFT,
  LINK_FEE,
  SCENE_FEE,
} from "@/lib/stream/credit/prices";

// 图片信息流自己的条款（老板 2026-12-20：直接上线）。HOA 和短信那一套在 /terms，是另一份，别合并。
// 改限制时跟 lib/stream/produce/direct.ts 里的两条对上；说到的功能要真的有。
export const metadata: Metadata = {
  title: "Picture Terms – WillingLink",
  description: "The rules for using the WillingLink picture feed.",
};

const EMAIL = "contact@fretgone.com";
const mail = (
  <a className="underline" href={`mailto:${EMAIL}`}>
    {EMAIL}
  </a>
);

const SECTIONS: [string, ReactNode][] = [
  [
    "Who we are",
    <p key="1">
      The WillingLink picture feed is run by FretGone LLC ("we"), 16192 Coastal
      Highway, Lewes, DE 19958. These terms are an agreement between you and us.
      If you don't agree to them, please don't use the feed. Our{" "}
      <Link className="underline" href="/privacy">
        Privacy Policy
      </Link>{" "}
      explains what we collect. Our other services have{" "}
      <Link className="underline" href="/terms">
        their own terms
      </Link>
      .
    </p>,
  ],
  [
    "You must be 18",
    <p key="2">
      You must be at least 18 years old to use the feed. Some pictures may not
      be suitable for younger people.
    </p>,
  ],
  [
    "What the feed does",
    <p key="3">
      Every picture here is made by a computer using AI. None of them is a
      photograph of a real event. A picture can be wrong, or look like something
      or someone that already exists. When you like a picture, we use how it was
      made to make new ones.
    </p>,
  ],
  [
    "What you may not do",
    <>
      <p>You may not use the feed to make, change or share:</p>
      <ul className="mt-2 list-disc space-y-1 pl-6">
        <li>
          anything sexual, suggestive or undressed involving someone who is,
          looks or may be under 18, whatever age is claimed and whether or not
          the character is human
        </li>
        <li>
          lifelike pictures of real people doing things they did not do,
          including any nude or sexual picture of a real person
        </li>
        <li>
          pictures meant to threaten, harass, deceive or blackmail someone
        </li>
        <li>anything that breaks the law or someone else's rights</li>
      </ul>
      <p className="mt-2">
        You may not try to get around our checks, use a program to send requests
        in bulk, or pretend to be another person to get their pictures.
      </p>
    </>,
  ],
  [
    "AI labels",
    <p key="5">
      New pictures carry hidden marks that say they were made with AI. You may
      not remove, hide or change them, or help anyone else do so. If you share a
      picture where people could take it for a real photograph, tell them it was
      made with AI. Anyone can{" "}
      <Link className="underline" href="/verify">
        check a picture
      </Link>{" "}
      for free.
    </p>,
  ],
  [
    "Publishing",
    <p key="6">
      A picture you make with the clapperboard stays off the public feed until
      you press Publish. After that, anyone can see it, save it and use it as a
      starting point for new pictures, and we can see it together with the words
      you typed. You can take it back at any time, but copies people saved and
      new pictures made from it may remain. We may also look at a picture and
      its words, published or not, when someone reports it or our automatic
      check stops it.
    </p>,
  ],
  [
    "Who owns the pictures",
    <p key="7">
      We don't claim to own the pictures you make. Under current U.S. law a
      picture made only by AI may have no copyright, so we can't promise that
      you own it or that others can't use it. You allow us to store the pictures
      you make, to show the ones you publish, and to use published ones to make
      new pictures.
    </p>,
  ],
  [
    "Prices",
    <>
      <p>
        Looking at pictures and liking them is free. Downloading a picture costs{" "}
        {dollars(LINK_FEE)}, or {dollars(LINK_FEE + CREATOR_FEE)} if another
        person made it with the clapperboard. Making a picture with the
        clapperboard costs {dollars(SCENE_FEE)}. The price is on the button, and
        your balance goes down as soon as you tap. Downloading the same picture
        again, or a picture you made, is free while it is still available here.
      </p>
      <p className="mt-2">
        Everyone starts with {dollars(GIFT)} from us. You can only spend it
        here. It can't be exchanged for money, moved to someone else or paid
        out. Creators earn nothing from downloads paid with it.
      </p>
      <p className="mt-2">
        When it runs out, you pay from your own wallet. If the picture was made
        by another person with the clapperboard, {dollars(CREATOR_FEE)} goes
        from your wallet straight to theirs and {dollars(LINK_FEE)} comes to us.
        We never hold the creator's part.
      </p>
      <p className="mt-2">
        You can have our {dollars(LINK_FEE)} connection fee back at any time,
        for any reason: write to {mail} and tell us which download and which
        wallet. The {dollars(CREATOR_FEE)} that went to a creator is not
        refundable, because it was sent straight to them and we never had it.
        Money from our free {dollars(GIFT)} is not paid back in cash. If a
        picture isn't drawn, or our automatic safety check takes it down right
        after it is drawn, we don't charge for it, and if you were charged by
        mistake we give the amount back. The {dollars(SCENE_FEE)} for making a
        picture with the clapperboard is not refundable once it is drawn. None
        of this limits rights the law gives you. You are paying for the file,
        not for a copyright, and other people can download the same picture.
      </p>
    </>,
  ],
  [
    "Your wallet",
    <>
      <p>
        Your wallet belongs to you. It holds USDC, a digital dollar issued by
        Circle, not by us. It opens with your device's face, fingerprint or
        screen lock. We don't have your key, so we can't take money out, freeze
        it or get it back for you. If you lose every device and account that
        holds your key, the money is lost.
      </p>
      <p className="mt-2">
        When you add money, you allow this site to spend up to that amount for
        the things you tap on. You will be asked again after that. A payment
        can't be undone once it is sent. Money sent to a wrong address or on
        another network can't be recovered.
      </p>
      <p className="mt-2">
        If your picture earns money before you have opened a wallet, it waits
        under a key kept in your browser. Clearing your browser, or staying away
        for some time, can delete that key and the money with it. Opening your
        wallet moves it somewhere safe.
      </p>
      <p className="mt-2">
        Coinbase, Cash App, Robinhood and others who sell or exchange USDC have
        their own terms, checks and fees. You are responsible for any tax on
        what you earn.
      </p>
    </>,
  ],
  [
    "Reporting and removal",
    <>
      <p>
        Use Report on any public picture. If a picture shows you, or someone you
        act for, nude or in a sexual way without consent, real or made with AI,
        write to {mail}. Tell us which picture it is, how to reach you, that you
        believe in good faith it was shared without consent, and sign with your
        name. We remove it, and copies we know of, within 48 hours of a valid
        request.
      </p>
      <p className="mt-2">
        Copyright owners can write to the same address. We stop people who
        repeatedly break these rules from publishing. We report child sexual
        abuse material as the law requires.
      </p>
    </>,
  ],
  [
    "No account",
    <p key="9">
      We recognize you by your browser and device, not by a password. Keep your
      device to yourself. If you clear your browser or change devices, we may
      not be able to bring back what you made or liked.
    </p>,
  ],
  [
    "What we may do",
    <p key="10">
      We may refuse a request, take down a picture, limit use, or change or stop
      the feed at any time, especially to follow the law or keep people safe.
    </p>,
  ],
  [
    "No warranty, and limits on liability",
    <p key="11">
      The feed is provided as it is. As far as the law allows, we make no
      promises about it, and we are not liable for indirect losses or for more
      than $100 in total. Some states don't allow these limits, so they may not
      apply to you.
    </p>,
  ],
  [
    "Law, changes and contact",
    <p key="12">
      Delaware law applies. If we change these terms in a way that matters, we
      will say so on the feed before the change applies. Questions: {mail}.
    </p>,
  ],
];

/** 对所有人开始收钱以后才写上 */
const PAID = ["Prices", "Your wallet"];
// 看的是现在的设置，不能提前做好一份放着
export const dynamic = "force-dynamic";

export default function PictureTermsPage() {
  const sections = payingEveryone()
    ? SECTIONS
    : SECTIONS.filter(([title]) => !PAID.includes(title));
  return (
    <main className="mx-auto max-w-2xl px-5 py-10 text-base leading-7">
      <h1 className="font-semibold text-2xl leading-tight">
        WillingLink picture terms
      </h1>
      <p className="mt-1 text-sm opacity-70">Updated December 24, 2026</p>
      {sections.map(([title, body], i) => (
        <section className="mt-7" key={title}>
          <h2 className="mb-1 font-semibold text-lg">
            {i + 1}. {title}
          </h2>
          {body}
        </section>
      ))}
    </main>
  );
}
