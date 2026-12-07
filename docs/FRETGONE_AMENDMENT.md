# Amend governing documents (修改章程)

Flow: owner fills `/amendment` → server stores the campaign and emails only the owner a confirmation link → owner presses the button on `/amendment/confirm/<id>#key=<token>` (a button, so mail scanners cannot trigger it) → server emails the Board (owner in Cc) asking it to put the amendment to an owner vote, with the formal steps for that state → server sends the Board a separate short "Notice to owners" to forward as is (no initiator email) → owners who support it print and sign the petition at `/amendment/<publicKey>` and return it to the Board.

There is no web "support" button (removed 2026-12-07 at jimmy's request): a click has no legal effect and is extra work for owners. What counts legally is a signed written petition to call a special meeting, the formal vote (meeting, ballot or proxy as the state and documents require), and the officer's signature and county recording. The old `amendment_response` table and milestone columns stay in the database but are unused.

## State law

`lib/fretgone/amendment/law.ts` lists all 50 states and DC. For FL, CA, TX, AZ, NV, CO, NC, VA, PA, WA, GA and IL the thresholds and the `PROCEDURES` (how the vote is taken, who signs, where it is recorded) were checked against statute text on 2026-12-07 (sources in each entry). Example: California requires a double-envelope secret ballot mailed 30 days before the deadline, counted in public by an inspector (Civ. Code 5100, 5115, 5120), then a certified, recorded amendment (4270). Other states get generic steps pointing to their own declaration and bylaws, with no numbers.

## Ops

- Migrations `lib/db/migrations/manual/fretgone-amendment*.sql` are applied to production.
- Optional `AMENDMENT_BASE_URL`.
- Offline check: `pnpm fretgone:amendment-selftest` (sends no mail).
