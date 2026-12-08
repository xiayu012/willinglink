import "server-only";

import { PDFDocument, type PDFFont, StandardFonts } from "pdf-lib";
import type { Section } from "./documents";

const HEADINGS = ["What is in this package", "Bring these too", "Before you go"];

export type Confirmation = { name: string; title: string; signedAt: string };

/** 每个文书各起一页；最后一页列出董事的在线确认。 */
export async function packagePdf(sections: Section[], confirmations: Confirmation[]): Promise<Uint8Array> {
  const pdf = await PDFDocument.create();
  const normal = await pdf.embedFont(StandardFonts.Helvetica);
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
  const [width, height, margin] = [612, 792, 54];
  let page = pdf.addPage([width, height]);
  let y = height - margin;
  const newPage = () => { page = pdf.addPage([width, height]); y = height - margin; };
  function draw(text: string, font: PDFFont, size: number) {
    const indent = text.match(/^ */)?.[0].length ? 18 : 0;
    let rest = text.trim();
    if (!rest) { y -= size; return; }
    const max = width - 2 * margin - indent;
    while (rest) {
      let end = rest.length;
      if (font.widthOfTextAtSize(rest, size) > max) {
        end = 1;
        while (end < rest.length && font.widthOfTextAtSize(rest.slice(0, end + 1), size) <= max) end++;
        const space = rest.lastIndexOf(" ", end);
        if (space > 0) end = space;
      }
      if (y - size < margin) newPage();
      page.drawText(rest.slice(0, end), { x: margin + indent, y: y - size, size, font });
      y -= size + 5;
      rest = rest.slice(end).trimStart();
    }
  }
  const all: Section[] = [...sections];
  if (confirmations.length) {
    all.push({
      title: "Director confirmations",
      lines: [
        "Each director below confirmed online that the resolution and minutes in this package accurately record the board's decision.",
        "",
        ...confirmations.map((c) => `    ${c.name}${c.title ? `, ${c.title}` : ""}: confirmed ${c.signedAt}`),
      ],
    });
  }
  all.forEach((section, i) => {
    if (i > 0) newPage();
    draw(section.title, bold, 16);
    y -= 8;
    for (const line of section.lines) draw(line, HEADINGS.some((h) => line.startsWith(h)) ? bold : normal, 11);
  });
  return pdf.save();
}
