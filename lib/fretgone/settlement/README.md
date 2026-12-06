# HOA property damage settlement

The homepage entry uses `/settlement`. Owners submit a short account and can add photographs, quotes, HOA documents or an existing email. Camera capture uses the visual inspection component. The case URL contains a private access credential in its fragment. Store it securely and do not share it with the HOA.

The case page can return the original evidence bytes as a download. A signed agreement PDF is available to a verified case owner after DocuSign reports completion. Both downloads require the case credential.

Apply `lib/db/migrations/manual/fretgone-settlement.sql` to an isolated database branch before applying it to production. The web app and existing Gmail poller must point at the same database. Restart or redeploy the Gmail daemon after applying the migration so its startup probe enables settlement ingestion. The poller matches an HOA reply by the Gmail thread and configured participants. The owner may forward records to the case's private Gmail plus address. Inbound records stay distinguishable from verified facts. No real addresses should be used in regression fixtures.

The existing Gmail OAuth credential supports verification and case correspondence. Owner verification and explicit approval of the current draft precede requesting Gmail delivery. An uncertain Gmail send can be checked by the exact Message-ID in Sent. An empty Sent lookup is not proof that sending failed. A new reply or attachment invalidates the analysis and draft, so the next offer can reflect the updated record. A synthetic self-addressed email confirmed that the case-style plus address reaches the company inbox and remains in the To header. Gmail also labeled that message SENT, so it cannot serve as an inbound daemon test.

Set `FRETGONE_SETTLEMENT_GEMINI_API_KEY` to an existing AI Studio key whose project shows Free tier. It serves both attachment extraction and analysis. The analysis separates maintenance, premature loss and additional damage attributed to delay, and it calculates a proposed range from amounts tied to evidence. HUD values are estimation references. Case comparisons require a verified source with an applicable outcome. Consult `docs/research/HOA_PROPERTY_DAMAGE_CASE_SOURCES.md` before adding commercial data. The optional CourtListener API currently yields research leads for review, and those results are excluded from the generated analysis.

Electronic signature requests use DocuSign. Configure `FRETGONE_DOCUSIGN_ACCOUNT_ID` and `FRETGONE_DOCUSIGN_HOST` for the intended account. The default host is the developer environment. For routine operation, grant consent to the dedicated signing account and configure `FRETGONE_DOCUSIGN_INTEGRATION_KEY`, `FRETGONE_DOCUSIGN_USER_ID` and `FRETGONE_DOCUSIGN_PRIVATE_KEY` for JWT OAuth. A short-lived `FRETGONE_DOCUSIGN_ACCESS_TOKEN` can instead be supplied for a smoke test. A completed envelope is checked against DocuSign before the owner can record receiving payment. The HOA pays through its existing arrangements. A recorded payment is the owner's confirmation.

Before public release, exercise a synthetic case on an isolated database, verify the mailbox's Gmail plus address delivery, use a DocuSign developer account with designated test recipients, and evaluate same-state case coverage. Production signing requires its own eligible integration and authorization.

Apply `lib/db/migrations/manual/fretgone-settlement.sql` first, then deploy or restart the Gmail poller, then enable public intake. A poller started without the settlement tables continues its existing workflows and does not route settlement mail until restarted. Verify a synthetic attachment reaches the case timeline before exposing intake.

DocuSign demo envelopes are test documents. Vercel production rejects the demo host, including when no explicit signing host was configured. See [DocuSign developer and production accounts](https://developers.docusign.com/platform/account).

For the current flow, FretGone owns the sending account and homeowners and HOA representatives sign without their own DocuSign accounts. Confirm the integration classification with DocuSign before selecting a plan. DocuSign lists a paid or eligible partner production account, administrator or developer access, and integration-key promotion as Go-Live prerequisites. For its embedded integration classification, DocuSign also lists an ISV Embed license. Configure production OAuth credentials after promotion, since secrets and redirect URIs are not copied automatically. See the [eSignature Go-Live requirements](https://developers.docusign.com/docs/esign-rest-api/go-live) and [production setup](https://developers.docusign.com/platform/go-live).

With signing credentials loaded in the shell, run this read-only account check before sending an envelope. It validates the configured account ID and API host against DocuSign OAuth user info. A passing result does not verify envelope delivery or signatures.

```sh
node --conditions=react-server --import tsx -e 'const { verifySigningAccount } = require("./lib/fretgone/settlement/signing.ts"); verifySigningAccount().then(({ sandbox }) => console.log(sandbox ? "Sandbox account verified" : "Production account verified")).catch((error) => { console.error(error.message); process.exitCode = 1; });'
```

Run `scripts/fretgone-settlement-case-integration.ts` with `POSTGRES_URL` set to the designated Neon migration test branch. It exercises the actual request handlers and storage with synthetic data and simulated DocuSign responses, then removes its fixture records.

The browser intake waits for the client form handler before allowing submission. Local Chromium with the real Next API and the isolated Neon test branch verified case creation, exact-byte PDF storage and download, and reopening the private case. The fixture records were removed. A separate Chromium run with JavaScript disabled confirmed that the intake submit button stays disabled.
