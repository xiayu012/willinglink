// 这个 IP 是不是机房或 VPN：是的话，它在哪跟他住哪没关系。本地查表，IP 不发给任何人。只有 IPv4（认不出的当不是）。
import { gunzipSync } from "node:zlib";
import { DATACENTER_V4 } from "./datacenter-ips";

let table: Buffer | undefined;

export function isDatacenter(ip: string): boolean {
  const parts = /^(?:::ffff:)?(\d+)\.(\d+)\.(\d+)\.(\d+)$/.exec(ip.trim())?.slice(1).map(Number);
  if (!parts || parts.some((x) => x > 255)) return false;
  const n = parts.reduce((a, x) => a * 256 + x, 0);
  table ??= gunzipSync(Buffer.from(DATACENTER_V4, "base64"));
  let low = 0, high = table.length / 8 - 1;
  while (low <= high) {
    const mid = (low + high) >> 1;
    if (n < table.readUInt32BE(mid * 8)) high = mid - 1;
    else if (n > table.readUInt32BE(mid * 8 + 4)) low = mid + 1;
    else return true;
  }
  return false;
}
