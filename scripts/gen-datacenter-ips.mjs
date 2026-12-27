// 机房和 VPN 的 IPv4 段，打成 lib/fretgone/brain/levers/datacenter-ips.ts（要更新时手动跑：node scripts/gen-datacenter-ips.mjs）。
// 来源 github.com/X4BNet/lists_vpn output/datacenter/ipv4.txt（MIT）；其中的 ASN 数据来自 IPLocate.io（CC BY-SA 4.0）。
import { writeFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';

const text = await (await fetch('https://raw.githubusercontent.com/X4BNet/lists_vpn/main/output/datacenter/ipv4.txt')).text();
// 名单里没有的：Anthropic 的出口（platform.claude.com/docs/en/api/ip-addresses），我们的云端测试从这里出去。
const EXTRA = ['160.79.104.0/21', '153.61.208.0/20'];
const ranges = [...text.split('\n'), ...EXTRA].filter((l) => /^\d+\.\d+\.\d+\.\d+\/\d+$/.test(l.trim())).map((l) => {
  const [ip, bits] = l.trim().split('/');
  const start = ip.split('.').reduce((n, x) => n * 256 + Number(x), 0);
  return [start, start + 2 ** (32 - Number(bits))];
}).sort((a, b) => a[0] - b[0]);
if (ranges.length < 10_000) throw new Error(`only ${ranges.length} ranges, not writing`);
const merged = [];
for (const [from, to] of ranges) {
  const last = merged.at(-1);
  if (last && from <= last[1]) last[1] = Math.max(last[1], to);
  else merged.push([from, to]);
}
const bytes = Buffer.alloc(merged.length * 8);
merged.forEach(([from, to], i) => { bytes.writeUInt32BE(from, i * 8); bytes.writeUInt32BE(to - 1, i * 8 + 4); });
writeFileSync('lib/fretgone/brain/levers/datacenter-ips.ts', `// 生成的文件，别手改：scripts/gen-datacenter-ips.mjs。起止各 4 字节（含两端），排好序、不重叠，gzip 后 base64。
// X4BNet/lists_vpn（MIT, Copyright (c) 2026 X4B (Mathew Heard)）；ASN 数据 IPLocate.io（CC BY-SA 4.0）。
export const DATACENTER_V4 = "${gzipSync(bytes, { level: 9 }).toString('base64')}";
`);
console.log(ranges.length, 'ranges ->', merged.length);
