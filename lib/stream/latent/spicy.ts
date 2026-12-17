import "server-only";

import { createHash } from "node:crypto";
import { direct } from "../produce/direct";
import { SubmitError } from "../record/format";
import { hostedUrl } from "../recipe/image-host";
import type { LatentGenome } from "./genome";

// Only the catalog's publisher-filtered Google image models are allowed here.
// Deliberately no unfiltered, video, or chat model IDs.
const TEXT_MODEL = "google/nano-banana-2-lite/text-to-image";
const EDIT_MODEL = "google/nano-banana-2-lite/edit";
const API_KEY_ENV = "SP_API_KEY";

export function spicyConfigured(): boolean {
  return Boolean(process.env[API_KEY_ENV]?.trim());
}

export function canUseSpicy(genome: LatentGenome): boolean {
  if (!spicyConfigured()) return false;
  if (!genome.refs?.length) return true;
  return genome.refs.length === 1 && Boolean(hostedUrl(genome.refs[0]));
}

function promptOf(genome: LatentGenome): string {
  return (genome.refs?.length
    ? genome.ask ?? ""
    : genome.text.map((part) => part.prompt.trim()).filter(Boolean).join(". ")
  ).trim().slice(0, 20_000);
}

export async function submitSpicy(
  genome: LatentGenome,
  webhook: string,
  context?: { jobIds: string[]; attempt: number }
): Promise<string> {
  const key = process.env[API_KEY_ENV]?.trim();
  if (!key || !canUseSpicy(genome)) throw new SubmitError(503);

  const prompt = promptOf(genome);
  if (!prompt) throw new SubmitError(422);

  // Defense in depth: apply the same three content limits used by the product's clapperboard.
  const description = genome.text.map((part) => part.prompt).join(". ");
  const checked = await direct(prompt, description);
  if (checked.kind === "declined") throw new SubmitError(422);

  const isEdit = Boolean(genome.refs?.length);
  const model = isEdit ? EDIT_MODEL : TEXT_MODEL;
  const input = isEdit
    ? {
        prompt: checked.prompt,
        image_urls: [hostedUrl(genome.refs![0])],
        aspect_ratio: "auto",
      }
    : { prompt: checked.prompt, aspect_ratio: "9:16" };

  const callback = new URL(webhook);
  callback.searchParams.set("provider", "spicy");
  const idem = createHash("sha256")
    .update(JSON.stringify([context?.jobIds ?? [], context?.attempt ?? 0, model, checked.prompt]))
    .digest("hex");
  const response = await fetch("https://api.spicyapi.ai/api/v1/jobs/createTask", {
    method: "POST",
    headers: {
      authorization: `Bearer ${key}`,
      "content-type": "application/json",
      "Idempotency-Key": idem,
    },
    body: JSON.stringify({ model, input, callBackUrl: callback.toString() }),
    signal: AbortSignal.timeout(15_000),
  });
  const result = (await response.json().catch(() => null)) as {
    code?: number;
    msg?: string;
    data?: { taskId?: string };
  } | null;
  if (!response.ok || result?.code !== 200 || !result.data?.taskId) {
    throw new SubmitError(response.ok ? 502 : response.status);
  }
  return result.data.taskId;
}
