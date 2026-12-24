import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Privacy Policy – WillingLink by FretGone LLC",
};

const CONTACT_EMAIL = "contact@fretgone.com";

export default function PrivacyPage() {
  return (
    <main className="mx-auto flex max-w-3xl flex-col gap-4 px-4 py-8 text-sm leading-relaxed">
      <h1 className="font-semibold text-2xl">
        Privacy Policy – WillingLink by FretGone LLC
      </h1>
      <p>
        This Privacy Policy describes how FretGone LLC (&quot;we&quot;,
        &quot;us&quot;, or &quot;our&quot;) collects, uses, and discloses your
        information when you use the WillingLink website and related services.
      </p>

      <p className="text-muted-foreground">Updated December 24, 2026</p>

      <h2 className="mt-4 font-semibold text-lg">1. Information We Collect</h2>
      <p>
        We may collect the following information when you visit, contact us, use
        our services, or apply for a role:
      </p>
      <ul className="list-disc space-y-1 pl-6">
        <li>First and last name</li>
        <li>Email address</li>
        <li>Phone number</li>
        <li>
          Your HOA or community, unit or property details, your role in the
          dispute, and information or documents you choose to share
        </li>
        <li>
          Technical information recorded on each visit: IP address and the
          approximate location it points to, browser, operating system and
          device details, screen size, language, time zone, the page you came
          from, and the pages and features you use. A cookie keeps a random
          identifier in your browser so we can tell returning visitors apart
        </li>
        <li>
          On the WillingLink picture feed: the pictures you look at, like, make,
          publish and download, what each download or drawing cost, and the
          words you type to make pictures
        </li>
        <li>
          If you write to Help on the picture feed: what you write or say, which
          we send through Vercel AI Gateway to OpenAI to answer you. We keep
          feedback word for word so we can read it and fix things; for other
          messages we keep only that you sent one, to limit use
        </li>
        <li>
          If you tap the microphone on the picture feed: the recording, which we
          send through Vercel AI Gateway to OpenAI to turn into text. We
          don&apos;t keep the recording; we keep only how long it was, to limit
          use
        </li>
        <li>
          If you open a wallet on the picture feed: its address, its public keys
          and your payments. Payments are recorded on a public blockchain that
          anyone can read. If you add money through Coinbase, we send it your
          wallet address, the amount and your IP address; it asks you for the
          rest and we don't receive it
        </li>
        <li>
          If you choose Face ID, fingerprint or another device unlock: a public
          key from your device. Your device checks your face or fingerprint. We
          never receive it
        </li>
        <li>
          Photos you choose to take for visual inspection (processed as
          described in Section 3; the original photo is not stored by FretGone)
        </li>
      </ul>

      <h2 className="mt-4 font-semibold text-lg">
        2. How We Use Your Information
      </h2>
      <p>We use the information we collect to:</p>
      <ul className="list-disc space-y-1 pl-6">
        <li>
          Respond to questions about HOA dispute resolution and our services
        </li>
        <li>
          Help prepare dispute-resolution requests, coordinate discussions,
          collect homeowner feedback, and prepare summaries and agreed next
          steps
        </li>
        <li>Send service-related updates you have requested or opted into</li>
        <li>Review applications for volunteer and paid roles</li>
        <li>
          Provide a visual standards reference for photos you choose to submit
          for inspection
        </li>
        <li>Maintain service records and operate and secure our website</li>
        <li>Understand who visits and how the website is used</li>
        <li>
          Recognize you on the picture feed without an account. If a new device
          looks like one you may have used, we may ask you to use Face ID or to
          pick out pictures you liked, made or looked at. Only pictures that
          other people can already see are used in these questions
        </li>
      </ul>
      <p>
        We do not use your information for unrelated promotional campaigns. Our
        SMS program is limited to transactional and informational messages
        related to your inquiry or participation in our services.
      </p>

      <h2 className="mt-4 font-semibold text-lg">
        3. Visual Inspection Photos
      </h2>
      <p>
        The visual inspection feature uses your browser camera. Periodic,
        low-resolution preview frames are sent to Google&apos;s Gemini Live
        service for capture guidance. If you enter a rule or question, Live may
        also request an approved data lookup when needed, such as decoding a
        clearly visible VIN or searching for a relevant definition. We send only
        the data needed for that lookup; a VIN is sent to the public NHTSA vPIC
        database and search queries are processed by Google.
      </p>
      <p>
        When you choose a full-quality still and ask us to check it, we send
        that still, your optional question, and any approved tool results to
        Google for a typed evidence assessment. This deployment uses
        Google&apos;s free tier; Google may use submitted content to improve its
        products. Google&apos;s handling of data it receives is also governed by
        Google&apos;s own terms and privacy policy.
      </p>
      <p>
        FretGone does not store the original photo in its database or in Vercel
        Blob. We store derived findings, your optional question, verified tool
        evidence and source links, the inspection standards and versions used,
        timestamps, prompt and model version information, and a cryptographic
        hash (SHA-256) of the photo for audit and result reuse. The report can
        be opened through a private, unguessable link without an account. Anyone
        who has that link can read the report.
      </p>
      <p>
        A visual inspection is a standards-based visual reference only. It is
        not an engineering inspection, workmanship ruling, legal determination,
        or confirmation of hidden conditions, and photographs cannot establish
        adhesion, surface-preparation level, moisture, hidden damage,
        millimeter-level gaps, precise measurements, or who caused a condition.
        FretGone is not endorsed by the Painting Contractors Association (PCA).
      </p>

      <p>
        Photos sent through a link in a community violation matter are
        different: we store the original photo, the time, who sent it, and a
        cryptographic hash, because they are part of that matter&apos;s record.
        The board can see them. The owner can see their own photos and the ones
        the board chooses to show them, without the name of the neighbor who
        took them. We also send each photo to Google Gemini on the same free
        tier described above, to describe what is visible in it.
      </p>

      <p>
        If an owner opens an evidence book to ask a court to pause work, the
        photos and written accounts that neighbors send go to that owner with
        the neighbor&apos;s name or email. The owner may give them to a lawyer,
        the court and the association. We keep the same record of time, sender
        and file hash, and we do not send these photos to Google Gemini.
      </p>

      <h2 className="mt-4 font-semibold text-lg">4. SMS Communication</h2>
      <p>
        If you opt in to text messages from WillingLink, we may send{" "}
        <strong>transactional and informational text messages</strong> from
        FretGone LLC (WillingLink) about your inquiry or service. These may
        include follow-up questions, discussion arrangements, and service
        updates. Contacting us by email does not by itself enroll you in text
        messages.
      </p>
      <p>
        Message frequency may vary depending on your inquiry and service
        activity. Message and data rates may apply according to your mobile
        carrier plan. You may opt out of SMS communication at any time by
        replying <strong>STOP</strong> to any message. For help, reply{" "}
        <strong>HELP</strong> or contact us at{" "}
        <a
          className="underline hover:text-foreground"
          href={`mailto:${CONTACT_EMAIL}`}
        >
          {CONTACT_EMAIL}
        </a>
        .
      </p>
      <p>
        We do not sell your phone number. SMS delivery may involve trusted
        service providers (such as messaging platforms) solely to deliver
        messages on our behalf.
      </p>
      <p>
        Consent to receive SMS messages is not required to use our service. If
        you prefer not to receive text messages, you can contact us by email at{" "}
        <a
          className="underline hover:text-foreground"
          href={`mailto:${CONTACT_EMAIL}`}
        >
          {CONTACT_EMAIL}
        </a>
        .
      </p>

      <h2 className="mt-4 font-semibold text-lg">5. Information Sharing</h2>
      <p>
        We do not sell your personal information. Providing dispute-resolution
        support may involve sharing relevant information with the HOA, other
        participants, or a mediator. Before a discussion begins, we clarify who
        will receive information and how discussion records or summaries will be
        shared. A private message to us should not be assumed to be legally
        privileged or automatically confidential.
      </p>

      <p>
        Service providers may process information to support email, messaging,
        hosting, storage, and AI-assisted work. Information you authorize a
        third-party tool to access is also subject to that provider’s privacy
        terms. We may disclose information when required by law.
      </p>

      <h2 className="mt-4 font-semibold text-lg">
        6. Data Retention and Security
      </h2>
      <p>
        We retain personal information only as long as necessary to fulfill the
        purposes described in this policy or as required by law. We use
        reasonable administrative, technical, and organizational measures to
        protect your information.
      </p>

      <h2 className="mt-4 font-semibold text-lg">7. Your Rights</h2>
      <p>You may contact us to:</p>
      <ul className="list-disc space-y-1 pl-6">
        <li>Request access to or a copy of your personal information</li>
        <li>Update or correct your contact details</li>
        <li>Withdraw SMS consent by replying STOP or contacting us directly</li>
        <li>
          Request deletion of your information, subject to legal obligations
        </li>
      </ul>

      <h2 className="mt-4 font-semibold text-lg">
        8. Tracking Signals and Changes
      </h2>
      <p>
        We don&apos;t use advertising or third-party analytics trackers to
        follow you across other websites. Because of that, the site does not
        change what it does when your browser sends a &quot;Do Not Track&quot;
        signal.
      </p>
      <p>
        If we change this policy, we post the new version on this page and
        change the date at the top. If the change matters, we also say so on the
        service before it applies.
      </p>

      <h2 className="mt-4 font-semibold text-lg">9. Contact Us</h2>
      <p>
        FretGone LLC, 16192 Coastal Highway, Lewes, DE 19958. For questions
        about this Privacy Policy, please contact:{" "}
        <a
          className="underline hover:text-foreground"
          href={`mailto:${CONTACT_EMAIL}`}
        >
          {CONTACT_EMAIL}
        </a>
        .
      </p>

      <p className="mt-4 text-muted-foreground">
        See also our{" "}
        <Link className="underline hover:text-foreground" href="/terms">
          Terms and Conditions
        </Link>
        .
      </p>

      <h2 className="mt-4 font-semibold text-lg">Company</h2>
      <p>FretGone LLC — WillingLink</p>
    </main>
  );
}
