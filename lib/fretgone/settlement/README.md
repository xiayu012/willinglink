# HOA property damage settlement

The homepage entry uses `/settlement`. Owners submit a short account and can add photographs, quotes, HOA documents or an existing email. Camera capture uses the visual inspection component. The case URL contains a private access credential in its fragment. Store it securely and do not share it with the HOA.

The case page can download the original evidence bytes. After the HOA accepts the current offer by email, the owner can prepare and download an agreement PDF. The verified owner uploads one PDF signed by both sides after they sign using their own method. The uploaded PDF is stored with the case and requires the private case credential to download.

Apply `lib/db/migrations/manual/fretgone-settlement.sql` to an isolated database branch before applying it to production. The web app and existing Gmail poller must point at the same database. Restart or redeploy the Gmail daemon after applying the migration so its startup probe enables settlement ingestion. The poller matches an HOA reply by the Gmail thread and configured participants. The owner may forward records to the case's private Gmail plus address. Inbound records stay distinguishable from verified facts. No real addresses should be used in regression fixtures.

The existing Gmail OAuth credential supports verification and case correspondence. Owner verification and explicit approval of the current draft precede requesting Gmail delivery. An uncertain Gmail send can be checked by the exact Message-ID in Sent. An empty Sent lookup is not proof that sending failed. A new reply or attachment invalidates the analysis and draft, so the next offer can reflect the updated record. A synthetic self-addressed email confirmed that the case-style plus address reaches the company inbox and remains in the To header. Gmail also labeled that message SENT, so it cannot serve as an inbound daemon test.

Set `FRETGONE_SETTLEMENT_GEMINI_API_KEY` to an existing AI Studio key whose project shows Free tier. It serves both attachment extraction and analysis. The analysis separates maintenance, premature loss and additional damage attributed to delay, and it calculates a proposed range from amounts tied to evidence. HUD values are estimation references. Case comparisons require a verified source with an applicable outcome. Consult `docs/research/HOA_PROPERTY_DAMAGE_CASE_SOURCES.md` before adding commercial data. The optional CourtListener API currently yields research leads for review, and those results are excluded from the generated analysis.

The upload records the owner confirmation that both parties signed. It does not authenticate the signatures. The HOA pays through its existing arrangements and the verified owner closes the case by confirming receipt after the signed PDF is on file.

Before public release, exercise a synthetic case on an isolated database, verify Gmail plus address delivery, and evaluate same-state case coverage.

Apply `lib/db/migrations/manual/fretgone-settlement.sql` first, then deploy or restart the Gmail poller, then enable public intake. A poller started without the settlement tables continues its existing workflows and does not route settlement mail until restarted. Verify a synthetic attachment reaches the case timeline before exposing intake.

Run `scripts/fretgone-settlement-case-integration.ts` with `POSTGRES_URL` set to the designated Neon migration test branch. It exercises the actual request handlers and storage with synthetic data, including generated PDF download, signed-file upload and payment closure, then removes its fixture records.

The browser intake waits for the client form handler before allowing submission. Local Chromium with the real Next API and the isolated Neon test branch verified case creation, exact-byte PDF storage and download, and reopening the private case. The fixture records were removed. A separate Chromium run with JavaScript disabled confirmed that the intake submit button stays disabled.
