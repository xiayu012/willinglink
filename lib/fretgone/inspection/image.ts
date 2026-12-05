import { createHash as nodeCreateHash } from "node:crypto";

export const ALLOWED_IMAGE_MIME_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
] as const;

export type AllowedImageMime = (typeof ALLOWED_IMAGE_MIME_TYPES)[number];

export type ImageDimensions = { width: number; height: number };

export function isAllowedImageMime(value: string): value is AllowedImageMime {
  return (ALLOWED_IMAGE_MIME_TYPES as readonly string[]).includes(value);
}

/**
 * Minimal header parser so the server validates the real pixel dimensions
 * instead of trusting client-supplied numbers. Returns null when the bytes do
 * not match a supported format.
 */
export function readImageDimensions(
  bytes: Uint8Array,
  mimeType: AllowedImageMime
): ImageDimensions | null {
  try {
    if (mimeType === "image/png") return readPngDimensions(bytes);
    if (mimeType === "image/jpeg") return readJpegDimensions(bytes);
    if (mimeType === "image/webp") return readWebpDimensions(bytes);
    return null;
  } catch {
    return null;
  }
}

function readPngDimensions(bytes: Uint8Array): ImageDimensions | null {
  if (bytes.length < 24) return null;
  const signature = [137, 80, 78, 71, 13, 10, 26, 10];
  if (!signature.every((value, index) => bytes[index] === value)) return null;
  if (String.fromCharCode(...bytes.slice(12, 16)) !== "IHDR") return null;
  const width = readUint32Be(bytes, 16);
  const height = readUint32Be(bytes, 20);
  return width > 0 && height > 0 ? { width, height } : null;
}

function readJpegDimensions(bytes: Uint8Array): ImageDimensions | null {
  if (bytes.length < 4 || bytes[0] !== 0xff || bytes[1] !== 0xd8) return null;
  let offset = 2;
  while (offset + 3 < bytes.length) {
    if (bytes[offset] !== 0xff) {
      offset += 1;
      continue;
    }
    const marker = bytes[offset + 1];
    offset += 2;
    if (
      marker === 0xd8 ||
      marker === 0x01 ||
      (marker >= 0xd0 && marker <= 0xd7)
    ) {
      continue;
    }
    if (marker === 0xd9 || marker === 0xda) return null;
    if (offset + 2 > bytes.length) return null;
    const segmentLength = (bytes[offset] << 8) | bytes[offset + 1];
    if (segmentLength < 2) return null;
    if (isStartOfFrame(marker)) {
      if (offset + 6 >= bytes.length) return null;
      const height = (bytes[offset + 3] << 8) | bytes[offset + 4];
      const width = (bytes[offset + 5] << 8) | bytes[offset + 6];
      return width > 0 && height > 0 ? { width, height } : null;
    }
    offset += segmentLength;
  }
  return null;
}

function isStartOfFrame(marker: number): boolean {
  return (
    (marker >= 0xc0 && marker <= 0xc3) ||
    (marker >= 0xc5 && marker <= 0xc7) ||
    (marker >= 0xc9 && marker <= 0xcb) ||
    (marker >= 0xcd && marker <= 0xcf)
  );
}

function readWebpDimensions(bytes: Uint8Array): ImageDimensions | null {
  if (bytes.length < 30) return null;
  if (String.fromCharCode(...bytes.slice(0, 4)) !== "RIFF") return null;
  if (String.fromCharCode(...bytes.slice(8, 12)) !== "WEBP") return null;
  const chunk = String.fromCharCode(...bytes.slice(12, 16));

  if (chunk === "VP8X") {
    const width = readUint24Le(bytes, 24) + 1;
    const height = readUint24Le(bytes, 27) + 1;
    return width > 0 && height > 0 ? { width, height } : null;
  }

  if (chunk === "VP8 ") {
    if (bytes[23] !== 0x9d || bytes[24] !== 0x01 || bytes[25] !== 0x2a) {
      return null;
    }
    const width = ((bytes[26] | (bytes[27] << 8)) & 0x3fff) + 0;
    const height = ((bytes[28] | (bytes[29] << 8)) & 0x3fff) + 0;
    return width > 0 && height > 0 ? { width, height } : null;
  }

  if (chunk === "VP8L") {
    if (bytes[20] !== 0x2f) return null;
    const bits = readUint32Le(bytes, 21);
    const width = (bits & 0x3fff) + 1;
    const height = ((bits >> 14) & 0x3fff) + 1;
    return width > 0 && height > 0 ? { width, height } : null;
  }

  return null;
}

function readUint32Be(bytes: Uint8Array, offset: number): number {
  return (
    ((bytes[offset] << 24) |
      (bytes[offset + 1] << 16) |
      (bytes[offset + 2] << 8) |
      bytes[offset + 3]) >>>
    0
  );
}

function readUint24Le(bytes: Uint8Array, offset: number): number {
  return bytes[offset] | (bytes[offset + 1] << 8) | (bytes[offset + 2] << 16);
}

function readUint32Le(bytes: Uint8Array, offset: number): number {
  return (
    (bytes[offset] |
      (bytes[offset + 1] << 8) |
      (bytes[offset + 2] << 16) |
      (bytes[offset + 3] << 24)) >>>
    0
  );
}

/** SHA-256 of the original still bytes. Only the hash is ever persisted. */
export function imageSha256(bytes: Uint8Array): string {
  return nodeCreateHash("sha256").update(bytes).digest("hex");
}

/** Cache key: image bytes + standard set/versions + prompt + model. */
export function inspectionCacheKey(args: {
  bytes: Uint8Array;
  standardSignature: string;
  promptVersion: string;
  model: string;
  contextSignature?: string;
}): string {
  const encoder = new TextEncoder();
  const hash = nodeCreateHash("sha256");
  hash.update(args.bytes);
  hash.update(encoder.encode("\0" + args.standardSignature));
  hash.update(encoder.encode("\0" + args.promptVersion));
  hash.update(encoder.encode("\0" + args.model));
  hash.update(encoder.encode("\0" + (args.contextSignature ?? "")));
  return hash.digest("hex");
}
