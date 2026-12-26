# FretGone API

The same assistant as the search box on fretgone.com, with clean JSON in and out.

```
POST https://fretgone.com/api/open/v1/ask
Content-Type: application/json

{ "text": "Our board raised dues 40% without a vote. What can I do? We are in Arizona." }
```

No key is needed. All requests without a key share one limit of 100 a day. A key, sent as `Authorization: Bearer <key>`, has its own limit.

Answer (one round usually takes 30 to 100 seconds):

```
{
  "conversation": "3f2a91c04be7d812",
  "reply": "What the assistant says to the person.",
  "letter": { "subject": "...", "body": "...", "please_check": ["lines the person did not tell us"] },
  "next": [{ "id": "records", "title": "...", "what": "...", "url": "https://fretgone.com/..." }]
}
```

- `letter` is `null` when there is none. It is never mixed into `reply`.
- To go on, send the same `conversation` back with the new `text`. Conversations are kept for 60 days and belong to the key that started them (or to keyless use).
- Each request stands alone, so several can run at once.
- Nothing is ever sent to anyone by this API unless the person agreed to it in the conversation.

Errors: `400` no text, `401` the key you sent is not valid, `404` conversation unknown to this key, `429` daily limit, `502` try again.

## Keys

Keys are optional.

`node scripts/api-key.mjs make <name> [--lab] [--per-day 200]`, `off <name>`, `list`. Only a fingerprint is stored in the database; the key itself is written to `~/.config/fretgone/api-keys.json` on the machine that made it. A `--lab` key is for our own trials: it does not count as a visitor, returns the cost and steps, and may pass `options`.

`node scripts/ask.mjs a.txt b.txt c.txt` asks several things at the same moment.
