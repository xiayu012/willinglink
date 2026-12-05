# Inspection tools

The Live model may request only functions in `registry.ts`. A server route validates each request and dispatches it to a named implementation; it never accepts an arbitrary URL or executes model-supplied code.

## Registered tools

- `decode_vehicle_vin` — calls the NHTSA vPIC `DecodeVinValues` endpoint. Input is a 17-character VIN (optional model year). Output retains queried time, source and limitations. Manufacturer-reported specifications do not prove actual use.
- `search_reference_sources` — opens a short server-side `gemini-4-live` session with built-in Google Search Grounding, then returns only HTTPS source URLs included in Google's grounding metadata and the query time. Google lists Search Grounding as supported on this model's free tier. However, a production request with the configured API key returned a 429 quota error, so this deployment currently cannot complete grounded searches. It fails closed without creating evidence; do not enable billing or treat model memory as searched evidence to work around this. The lookup uses an independent backend call while the camera Live session keeps its allowlisted custom functions. Prefer primary sources and preserve uncertainty about whether a source controls an HOA rule.

## Add a tool

1. Add a single server-only implementation file following `_template.ts`.
2. Define bounded input validation, fixed host/source, timeout, output limits, provenance, and limitations.
3. Add its declaration and exact name to `registry.ts`; register its dispatcher in the tools route.
4. Add offline tests for valid input, rejected input, provenance, and error handling.
5. Confirm the final Decision receives the same tool receipt and preserves its sources.

Tools must be explicitly reviewed and registered. Never allow the model to provide a URL, HTTP method, credential, or arbitrary code for execution.
