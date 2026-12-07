# Amend governing documents (修改章程)

Flow: owner fills `/amendment` → server stores the campaign and emails only the owner a confirmation link → owner presses the button on `/amendment/confirm/<id>#key=<token>` (a button, not link-open, so mail scanners cannot trigger it) → server emails the Board through `sendGmailMessage` (owner in Cc, so replies reach the owner) asking it to forward an invitation → each owner opens `/amendment/<publicKey>` and answers Support / Questions / Not now with unit and name → the owner watches progress at `/amendment/owner/<id>#key=<token>`.

- Why the Board forwards: Fla. Stat. 720.303(5) withholds owners' emails from inspection, so residents cannot reach each other.
- A click is a support signal, not a vote: 720.306 has no email voting or written consent. One answer per unit (re-answering overwrites).
- Thresholds (`lib/fretgone/amendment/law.ts`, Florida only, from 720.306 as of 2024): 10% of voting interests can call a special meeting, two-thirds pass an amendment, 14 days' notice, full text required, effective on recording. Governing documents may differ; other states get no thresholds and a "check your documents" notice.
- Abuse limits: 5 campaigns per IP per day, 2 per Board email per day. The owner's email is verified before anything reaches the Board (one-use token; `mail_state` stays `pending` until confirmed).
- Mail is plain text (the Gmail primitive is text only), so the "button" is a link.
- Production needs `lib/db/migrations/manual/fretgone-amendment.sql` and `fretgone-amendment-verify.sql` applied by hand, and optionally `AMENDMENT_BASE_URL`.
- Offline check: `pnpm fretgone:amendment-selftest`. It sends no mail.

## After confirmation (simulated end to end on production, 2026-12-07)
- The Board gets two emails: a letter (owner in Cc) and a separate "Invitation for owners" containing only the invitation and link, so forwarding it does not expose the Board letter or the initiator's email.
- Milestones: the first time support reaches 10% of voting interests, the initiator is emailed a draft signed petition to call a special meeting (720.306(3)) with the supporting units; at two-thirds, the initiator is emailed the voting and recording steps (720.306(1)(b), (1)(e)). Each milestone is claimed once (`special_notified_at`, `pass_notified_at`); needs `fretgone-amendment-milestones.sql`.

## State coverage (2026-12-07)
`lib/fretgone/amendment/law.ts` lists all 50 states and DC. Thresholds were checked against statute text for FL, CA, TX, AZ, NV, CO, NC, VA, PA, WA, GA and IL (sources in each entry). Every other state names its main HOA statute (or says none was found) and has no thresholds: emails tell the parties to follow their own declaration and bylaws, and no milestone emails are sent. Add a state by checking the statute text and filling its numbers and `sources`.
