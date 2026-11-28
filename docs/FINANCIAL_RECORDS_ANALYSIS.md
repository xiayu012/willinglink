# HOA financial-record attachment review

## Current behavior

The Gmail poller can optionally recognize the homeowner's financial-record request, connect later files from the same Gmail thread, extract text from PDF/CSV/XLSX, and prepare a first-pass review. Analysis is off by default. The ordinary Gmail intake and IDR reply path do not change when it is off.

To associate a case, the thread must contain a message from an external sender that requests HOA financial records, is addressed to an HOA recipient, and includes `contact@fretgone.com`. A forwarded file in a separate or ambiguous thread is not analyzed or sent to anyone; limited metadata is retained only when its message itself looks like an HOA financial-record attachment. The first message need not have been seen by the poller if Gmail still returns it in the same thread.

Supported files are text PDF, CSV, and XLSX. A scan without selectable text is marked as unreadable. Limits are five attachments per message, 8 MiB per file, 32 MiB expanded XLSX data, 40 PDF pages, and 20,000 extracted characters per file. The original attachments remain in Gmail; file bytes and full extracted text are not copied into Neon. The database stores hashes, filenames, source message/thread IDs, processing status, and the evidence-based findings needed for the report.

Extracted text is sent to Vercel AI Gateway using `openai/gpt-4.1-mini`. Findings must quote text and identify a page, sheet, or row marker that exists in the extracted source. This is a preliminary document review, not an audit. It may identify arithmetic differences, possible repeated entries, missing support within the received files, or changes across periods. It does not establish that an invoice was paid, that a repeated row is a duplicate payment, that a cost is above market, or that anyone acted improperly. Reports go only to the sender of the original qualifying request as a new private email, without copying the HOA. Unknown send outcomes are not retried automatically.

## Enabling it

1. Apply `lib/db/migrations/manual/fretgone-gmail-financial-records.sql` after the Gmail receipts and polling migrations.
2. Set `AI_GATEWAY_API_KEY` in the Gmail poller's runtime environment.
3. Set `FRETGONE_FINANCIAL_ANALYSIS_ENABLED=1` in that same environment and restart the worker.

If the flag is unset, the key is missing, or the migration is unavailable, analysis stays disabled. This repository change does not apply the migration, change production environment variables, deploy the worker, or process live HOA files.
