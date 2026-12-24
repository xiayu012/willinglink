import { packagePdf } from "@/lib/fretgone/bank-access/pdf";
import { loadPublicPetition } from "@/lib/fretgone/special-meeting/store";
import { human } from "@/workers/gmail/dates.mjs";
import { declarationLines, proxyForm } from "@/workers/gmail/election-votes.mjs";
import { revocationForm } from "@/workers/gmail/proposal-vote.mjs";

export const runtime = "nodejs";

// 选举凑票的两张纸：/petition/<ref>/proxy 委托票（邻居签），/petition/<ref>/candidate 参选报名书（候选人签）。PDF 排版沿用银行文书那套。
// 标准字体只认西文字符：弯引号换直的，带声调的字母留着，别的（表情、中文）换成 ?，免得整张纸打不出来。
const printable = (s: string) =>
  s.replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/[–—]/g, "-").normalize("NFC").replace(/[^\x20-\x7e\xa0-\xff§]/gu, "?").replace(/\b20\d\d-\d\d-\d\d\b/g, (d) => human(d));

const LINE = "______________________________";

export async function GET(_request: Request, { params }: { params: Promise<{ ref: string; form: string }> }) {
  const { ref, form } = await params;
  if (!/^[a-z0-9]{6,12}$/.test(ref) || !["proxy", "candidate", "revoke"].includes(form)) return new Response("Not found", { status: 404 });
  const p = await loadPublicPetition(ref).catch(() => null);
  const fits = p && (p.mode === "vote" ? form !== "candidate" : p.mode === "election" && form !== "revoke");
  if (!p || !fits) return new Response("Not found", { status: 404 });
  let sections: { title: string; lines: string[] }[];
  if (form === "revoke") {
    sections = [revocationForm(p)];
  } else if (form === "proxy") {
    const page = proxyForm(p);
    if (!page) return new Response("This election does not use a proxy form from us. Use the ballot or the form your board sent.", { status: 404 });
    sections = [page];
  } else {
    sections = (p.items.length ? p.items : [""]).slice(0, 10).map((name) => ({
      title: "Candidate for the board of directors",
      lines: [...declarationLines(p, name), "", `Name (print): ${name || LINE}`, "", `Home (address or unit): ${LINE}`, "", `Email or phone: ${LINE}`, "", `Signature: ${LINE}`, "", `Date: ${LINE}`],
    }));
  }
  const bytes = await packagePdf(sections.map((s) => ({ title: printable(s.title), lines: s.lines.map(printable) })), []);
  return new Response(Buffer.from(bytes), {
    headers: { "Content-Type": "application/pdf", "Content-Disposition": `inline; filename="${form}-form.pdf"`, "Cache-Control": "no-store", "X-Robots-Tag": "noindex" },
  });
}
