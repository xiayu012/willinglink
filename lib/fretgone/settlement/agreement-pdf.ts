import "server-only";

import { PDFDocument, type PDFFont, StandardFonts } from "pdf-lib";

export async function isReadableAgreementPdf(bytes: Uint8Array) {
  try {
    const document = await PDFDocument.load(bytes, { updateMetadata: false });
    return document.getPageCount() > 0;
  } catch {
    return false;
  }
}

export function checkAgreementPdfText(text: string) {
  // The built-in PDF font uses WinAnsi. Refuse unsupported characters instead
  // of silently changing the agreed terms in the downloadable document.
  if (/[^\n\r\x20-\x7e\xa0-\xff€‚ƒ„…†‡ˆ‰Š‹ŒŽ‘’“”•–—˜™š›œžŸ]/u.test(text)) {
    throw new RangeError("The agreement PDF supports English and Western European characters. Revise the proposal to use supported characters.");
  }
}

export async function agreementPdf(agreement: string): Promise<Uint8Array> {
  checkAgreementPdfText(agreement);
  const pdf = await PDFDocument.create();
  const normal = await pdf.embedFont(StandardFonts.Helvetica);
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
  const width = 612;
  const height = 792;
  const margin = 54;
  let page = pdf.addPage([width, height]);
  let y = height - margin;
  function nextPage() {
    page = pdf.addPage([width, height]);
    y = height - margin;
  }
  function draw(line: string, font: PDFFont, size: number) {
    if (y - size < margin) nextPage();
    if (line) page.drawText(line, { x: margin, y: y - size, size, font });
    y -= size + 6;
  }
  function wrap(line: string) {
    let remaining = line.trim();
    while (normal.widthOfTextAtSize(remaining, 11) > width - 2 * margin) {
      let end = 1;
      while (
        end < remaining.length &&
        normal.widthOfTextAtSize(remaining.slice(0, end + 1), 11) <= width - 2 * margin
      ) end++;
      const space = remaining.lastIndexOf(" ", end);
      if (space > 0) end = space;
      draw(remaining.slice(0, end), normal, 11);
      remaining = remaining.slice(end).trimStart();
    }
    draw(remaining, normal, 11);
  }
  const [title, ...body] = agreement.split("\n");
  draw(title, bold, 19);
  for (const line of body) wrap(line);
  if (y - 112 < margin) nextPage();
  y -= 24;
  draw("Homeowner signature: __________________________    Date: ______________", normal, 11);
  y -= 20;
  draw("HOA representative name and title: _____________________________________", normal, 11);
  y -= 12;
  draw("HOA representative signature: ___________________    Date: ______________", normal, 11);
  return pdf.save();
}
