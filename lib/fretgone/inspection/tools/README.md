# Inspection tools

The Live model may request only functions in `registry.ts`. A server route validates each request and dispatches it to a named implementation; it never accepts an arbitrary URL or executes model-supplied code.

## Registered tools

- `decode_vehicle_vin` — calls the NHTSA vPIC `DecodeVinValues` endpoint. Input is a 17-character VIN (optional model year). Output retains queried time, source and limitations. Manufacturer-reported specifications do not prove actual use.
- `search_reference_sources` — opens a short server-side session using the configured Live model with built-in Google Search Grounding. It sends the query through realtime text input and returns only HTTPS URLs present in Google's grounding metadata, along with the query time. This keeps the search lookup independent from the camera Live session while both use the same configured model. The current production free-tier key returns a Google 1011 quota error before the Live session is established, so Search Grounding is currently unavailable in production; the tool fails closed and creates no evidence. Do not enable billing or treat model memory as searched evidence to work around this. Prefer primary sources and preserve uncertainty about whether a source controls an HOA rule.

## Add a tool

1. Add a single server-only implementation file following `_template.ts`.
2. Define bounded input validation, fixed host/source, timeout, output limits, provenance, and limitations.
3. Add its declaration and exact name to `registry.ts`; register its dispatcher in the tools route.
4. Add offline tests for valid input, rejected input, provenance, and error handling.
5. Confirm the final Decision receives the same tool receipt and preserves its sources.

Tools must be explicitly reviewed and registered. Never allow the model to provide a URL, HTTP method, credential, or arbitrary code for execution.
