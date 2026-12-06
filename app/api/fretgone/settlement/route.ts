import { z } from "zod";
import { createCase, readFiles, uploadLimit } from "@/lib/fretgone/settlement/store";

export const runtime = "nodejs";

const intake = z.object({
  email: z.string().email().max(254),
  hoaEmail: z.union([z.string().email().max(254), z.literal("")]).optional(),
  state: z.string().regex(/^(AL|AK|AZ|AR|CA|CO|CT|DE|DC|FL|GA|HI|ID|IL|IN|IA|KS|KY|LA|ME|MD|MA|MI|MN|MS|MO|MT|NE|NV|NH|NJ|NM|NY|NC|ND|OH|OK|OR|PA|RI|SC|SD|TN|TX|UT|VT|VA|WA|WV|WI|WY)$/),
  summary: z.string().min(10).max(8000),
});

export async function POST(request: Request) {
  if (Number(request.headers.get("content-length")) > uploadLimit + 48_000) {
    return Response.json({ error: "Uploads must total 4 MB or less." }, { status: 413 });
  }
  try {
    const form = await request.formData();
    const field = (name: string) => String(form.get(name) || "").trim();
    const parsed = intake.safeParse({
      email: field("email").toLowerCase(),
      hoaEmail: field("hoaEmail").toLowerCase(),
      state: field("state").toUpperCase(),
      summary: field("summary"),
    });
    if (!parsed.success || parsed.data.email === parsed.data.hoaEmail) {
      return Response.json({ error: "Check the email addresses, state, and description." }, { status: 400 });
    }
    const files = await readFiles(form);
    const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
    const result = await createCase(parsed.data, files, ip);
    if (!result) return Response.json({ error: "Please try again tomorrow." }, { status: 429 });
    return Response.json(result, { status: 201, headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return error instanceof RangeError || error instanceof TypeError
      ? Response.json({ error: error instanceof RangeError ? error.message : "The upload could not be read." }, { status: 400 })
      : Response.json({ error: "Case intake is temporarily unavailable." }, { status: 503 });
  }
}
